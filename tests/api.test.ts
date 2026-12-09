import { describe, expect, it } from "vitest";
import { POST as analyze } from "@/app/api/analyze/route";
import { GET as health } from "@/app/api/health/route";
import { GET as healthz } from "@/app/healthz/route";
import { POST as portfolio } from "@/app/api/portfolio/route";
import { splitLines } from "@/lib/client/ndjson";
import { gatherDocuments } from "@/lib/data/market";
import { SampleProvider } from "@/lib/data/sample";
import { analysisStream } from "@/lib/stream";
import { reliance } from "./helpers";

const post = (body: string, headers: Record<string, string> = {}) =>
  new Request("http://localhost/api/analyze", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body,
  });

describe("API", () => {
  it("rejects bad requests with clear status codes", async () => {
    expect((await analyze(post("{}", { "content-type": "text/plain" }))).status).toBe(415);
    expect((await analyze(post("{}", { origin: "https://evil.example" }))).status).toBe(403);
    expect((await analyze(post("{", {}))).status).toBe(400);
    expect((await analyze(post(JSON.stringify({ symbol: "FAKE.NS" })))).status).toBe(400);
    expect((await analyze(post(JSON.stringify({ symbol: "TCS.NS", admin: true })))).status).toBe(
      400,
    );
    expect((await analyze(post("{}", { "content-length": "999999" }))).status).toBe(413);
  });

  it("rejects too many feed items and unsafe links", async () => {
    const item = { title: "Headline", publisher: "Someone", url: "javascript:alert(1)" };
    expect((await analyze(post(JSON.stringify({ symbol: "TCS.NS", feed: [item] })))).status).toBe(
      400,
    );
    const many = Array.from({ length: 6 }, () => ({ title: "Headline", publisher: "Someone" }));
    expect((await analyze(post(JSON.stringify({ symbol: "TCS.NS", feed: many })))).status).toBe(
      400,
    );
  });
});

describe("API: portfolio, health and stream", () => {
  it("builds a portfolio and validates its input", async () => {
    const candidate = {
      symbol: "TCS.NS",
      name: "TCS",
      sector: "IT",
      direction: "outperform",
      probability: 0.7,
      volatility: 0.2,
    };
    const ok = await portfolio(
      new Request("http://localhost/api/portfolio", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ candidates: [candidate] }),
      }),
    );
    expect(ok.status).toBe(200);
    expect((await ok.json()).positions).toHaveLength(1);
    const bad = await portfolio(
      new Request("http://localhost/api/portfolio", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ candidates: [] }),
      }),
    );
    expect(bad.status).toBe(400);
  });

  it("reports health without revealing the key", async () => {
    const body = await health().json();
    expect(body).toEqual({ status: "ok", ai: expect.any(Boolean) });
  });

  it("serves the same payload at /healthz for container probes", async () => {
    const body = await healthz().json();
    expect(body).toEqual({ status: "ok", ai: expect.any(Boolean) });
  });

  it("streams agent steps and then the analysis", async () => {
    const text = await new Response(
      analysisStream({ symbol: "RELIANCE.NS", feed: [] }, null, new SampleProvider()),
    ).text();
    const { lines } = splitLines(text);
    const types = lines.map((line) => (line as { type: string }).type);
    expect(types[0]).toBe("event");
    expect(types.at(-1)).toBe("result");
  });

  it("numbers documents and marks live feed items", async () => {
    const pack = await gatherDocuments(reliance, new SampleProvider(), [
      { title: "RBI raises repo rate", text: "", publisher: "RBI", url: "https://rbi.org.in/x" },
    ]);
    expect(pack.docs.map((doc) => doc.id)).toEqual(pack.docs.map((_, index) => `D${index + 1}`));
    expect(pack.docs.at(-1)).toMatchObject({
      addedByUser: true,
      trust: "official",
      text: "RBI raises repo rate",
    });
  });
});
