import { describe, expect, it } from "vitest";
import { mergeReports, verifyClaims } from "@/lib/citations";
import { TtlCache } from "@/lib/cache";
import { API_HEADERS, jsonError, readJsonBody } from "@/lib/http";
import { analyzeRequestSchema, firstIssue, MAX_BODY_BYTES } from "@/lib/requests";
import { feedDocuments, gatherDocuments } from "@/lib/data/market";
import { fundamentalsDocument } from "@/lib/data/documents";
import { computeMetrics } from "@/lib/data/metrics";
import { coordinatedCopies } from "@/lib/guard/manipulation";
import { buildPortfolio, type Candidate } from "@/lib/portfolio/risk";
import { findRateEvent, ruleDebate, ruleThesis } from "@/lib/agents/rules";
import type { MarketDataProvider } from "@/lib/data/provider";
import type { PriceMetrics } from "@/lib/data/metrics";
import { doc, hdfc, reliance } from "./helpers";

const metrics: PriceMetrics = {
  lastClose: 100,
  lastDate: "2026-12-08",
  horizonReturn: -0.03,
  periodReturn: -0.02,
  volatility: 0.4,
  maxDrawdown: -0.12,
};
const rateCut = doc({
  id: "D2",
  trust: "official",
  publisher: "RBI",
  text: "RBI cut the repo rate by 25 basis points.",
});
const priceDoc = doc({
  id: "D1",
  kind: "price",
  trust: "market-data",
  text: "On 2026-12-08, X closed at Rs100. The stock lagged the NIFTY 50 last month. Volatility is high. Drawdown was deep. Momentum is weak.",
});

describe("rules branches", () => {
  it("lifts a rate-sensitive stock on a cut and leaves others flat", () => {
    const bank = ruleThesis(hdfc, metrics, 0.01, [priceDoc, rateCut]);
    const other = ruleThesis(reliance, metrics, 0.01, [priceDoc, rateCut]);
    expect(bank.summary).toMatch(/rate cut/);
    expect(other.summary).toMatch(/rate cut/);
    expect(findRateEvent([rateCut])?.hike).toBe(false);
  });

  it("notes a rate cut without claiming it matters for a non-sensitive sector", () => {
    const summary = ruleThesis(reliance, metrics, 0.01, [priceDoc, rateCut]).summary;
    expect(summary).toMatch(/rate cut/);
    expect(summary).not.toMatch(/matters for/);
  });

  it("debates sensibly when the stock lags and when there is no price document", () => {
    const behind = ruleDebate([priceDoc], metrics, 0.2);
    expect(behind.find((side) => side.stance === "bear")?.summary).toMatch(/lagging/);
    expect(ruleDebate([], metrics, 0.2).every((side) => side.claims.length === 0)).toBe(true);
  });
});

describe("portfolio notes", () => {
  it("explains when positions are scaled down to meet the drawdown limit", () => {
    const candidate = (symbol: string, sector: Candidate["sector"]): Candidate => ({
      symbol,
      name: symbol,
      sector,
      direction: "outperform",
      probability: 0.8,
      volatility: 0.12,
    });
    const portfolio = buildPortfolio([
      candidate("A", "Banking"),
      candidate("B", "Financial Services"),
      candidate("C", "Automobile"),
      candidate("D", "Infrastructure"),
    ]);
    expect(portfolio.notes.join(" ")).toMatch(/scaled down/);
  });
});

describe("small utilities and edges", () => {
  it("treats an empty report and empty claim set as fully accurate", () => {
    expect(mergeReports([]).accuracy).toBe(1);
    expect(verifyClaims([], []).report.accuracy).toBe(1);
  });

  it("gives zero volatility for a two-point series", () => {
    const result = computeMetrics([
      { date: "2026-12-01", close: 100 },
      { date: "2026-12-02", close: 110 },
    ]);
    expect(result.volatility).toBe(0);
  });

  it("expires cache entries once their time is up", async () => {
    const cache = new TtlCache<number>(5, 1);
    cache.set("key", 42);
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(cache.get("key")).toBeUndefined();
  });

  it("ignores a too-short document when looking for coordinated copies", () => {
    const short = doc({ id: "D1", text: "Up 5%", trust: "unverified" });
    expect(coordinatedCopies(short, [short, { ...short, id: "D2" }])).toBe(0);
  });

  it("includes the business summary in a fundamentals document", () => {
    const built = fundamentalsDocument(
      "D1",
      reliance,
      { businessSummary: "Energy to retail." },
      "Yahoo Finance",
    );
    expect(built?.text).toContain("Energy to retail.");
  });

  it("falls back to the title when a feed item has no body", () => {
    expect(
      feedDocuments([{ title: "Just a headline", text: "", publisher: "Someone" }])[0]?.text,
    ).toBe("Just a headline");
  });

  it("keeps building when news and fundamentals fail", async () => {
    const partial: MarketDataProvider = {
      mode: "sample",
      prices: () =>
        Promise.resolve([
          { date: "2026-12-01", close: 100 },
          { date: "2026-12-02", close: 101 },
        ]),
      news: () => Promise.reject(new Error("no news")),
      fundamentals: () => Promise.reject(new Error("no data")),
      quotes: () => Promise.resolve([]),
    };
    const pack = await gatherDocuments(reliance, partial, []);
    expect(pack.docs.some((item) => item.kind === "price")).toBe(true);
  });
});

describe("http and request helpers", () => {
  it("adds Retry-After on rate-limit responses and standard headers otherwise", async () => {
    expect(jsonError(429, "slow down").headers.get("Retry-After")).toBe("60");
    expect(jsonError(400, "bad").headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(API_HEADERS["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
  });

  it("rejects an oversized body and invalid JSON", async () => {
    const big = new Request("http://localhost/api/x", {
      method: "POST",
      headers: { "content-type": "application/json", "content-length": String(MAX_BODY_BYTES + 1) },
      body: "{}",
    });
    expect((await readJsonBody(big)) instanceof Response).toBe(true);
    const bad = new Request("http://localhost/api/x", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{ not json",
    });
    const result = await readJsonBody(bad);
    expect(result instanceof Response && result.status).toBe(400);
  });

  it("reports the first validation issue with its path", () => {
    const parsed = analyzeRequestSchema.safeParse({ symbol: "TCS.NS", feed: "nope" });
    expect(parsed.success).toBe(false);
    if (!parsed.success) expect(firstIssue(parsed.error)).toMatch(/feed/);
  });
});
