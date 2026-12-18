import { afterEach, describe, expect, it, vi } from "vitest";
import { fundamentalsDocument } from "@/lib/data/documents";
import { gatherDocuments, type FeedItem } from "@/lib/data/market";
import type { MarketDataProvider } from "@/lib/data/provider";
import { formatPercent, maxDrawdown } from "@/lib/data/metrics";
import { sameOrigin } from "@/lib/http";
import { analysisStream } from "@/lib/stream";
import { splitLines } from "@/lib/client/ndjson";
import { SampleProvider } from "@/lib/data/sample";
import { reliance } from "./helpers";

afterEach(() => vi.restoreAllMocks());

/** A "live" provider whose network always fails, to exercise the sample fallback. */
const brokenLive: MarketDataProvider = {
  mode: "live",
  prices: () => Promise.reject(new Error("network down")),
  news: () => Promise.resolve([]),
  fundamentals: () => Promise.resolve({}),
  quotes: () => Promise.reject(new Error("network down")),
};

describe("market data assembly", () => {
  it("falls back to labelled sample data when live data fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const pack = await gatherDocuments(reliance, brokenLive, []);
    expect(pack.mode).toBe("sample");
    expect(pack.docs[0]?.publisher).toBe("Sample data (offline)");
  });

  it("numbers feed items after the market documents", async () => {
    const feed: FeedItem[] = [
      {
        title: "Extra headline from a desk",
        text: "",
        publisher: "Reuters",
        url: "https://reuters.com/x",
      },
    ];
    const pack = await gatherDocuments(reliance, new SampleProvider(), feed);
    expect(pack.docs.at(-1)).toMatchObject({
      addedByUser: true,
      title: "Extra headline from a desk",
    });
  });
});

describe("documents", () => {
  it("omits the fundamentals document when there is nothing to say", () => {
    expect(fundamentalsDocument("D1", reliance, {}, "Yahoo Finance")).toBeUndefined();
  });

  it("builds a fundamentals document from partial data", () => {
    const doc = fundamentalsDocument("D2", reliance, { trailingPE: 22 }, "Yahoo Finance");
    expect(doc?.text).toContain("trailing P/E ratio is 22.0");
  });
});

describe("metrics edges", () => {
  it("shows zero as a flat percentage and an empty series as no drawdown", () => {
    expect(formatPercent(0)).toBe("0.0%");
    expect(maxDrawdown([])).toBe(0);
  });
});

describe("same-origin check", () => {
  it("allows same host, blocks another host, and rejects a broken origin", () => {
    const request = (origin: string) =>
      new Request("http://localhost/api/analyze", { headers: { origin } });
    expect(sameOrigin(request("http://localhost"))).toBe(true);
    expect(sameOrigin(request("https://evil.example"))).toBe(false);
    expect(sameOrigin(request("not-a-url"))).toBe(false);
    expect(sameOrigin(new Request("http://localhost/api/analyze"))).toBe(true);
  });
});

describe("analysis stream failures", () => {
  it("sends an error line when the stock is unknown", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const stream = analysisStream(
      { symbol: "NOPE.NS", feed: [] } as never,
      null,
      new SampleProvider(),
    );
    const { lines } = splitLines(`${await new Response(stream).text()}`);
    expect(lines.some((line) => (line as { type: string }).type === "error")).toBe(true);
  });

  it("stops cleanly when the reader is cancelled", async () => {
    const reader = analysisStream(
      { symbol: "RELIANCE.NS", feed: [] },
      null,
      new SampleProvider(),
    ).getReader();
    await reader.read();
    await expect(reader.cancel()).resolves.toBeUndefined();
  });
});
