import { TtlCache } from "../cache";
import { trustOf } from "../guard/trust";
import type { SourceDoc, StockInfo } from "../types";
import { fundamentalsDocument, newsDocument, priceDocument } from "./documents";
import { computeMetrics, type PriceMetrics } from "./metrics";
import type { MarketDataProvider, NewsItem } from "./provider";
import { SampleProvider } from "./sample";
import { BENCHMARK } from "./universe";

const DATA_TIMEOUT_MS = 8_000;
const MARKET_CACHE = new TtlCache<MarketSnapshot>(50, 5 * 60_000);

/** An item a person adds to the feed live, e.g. a judge's Market Shock headline. */
export interface FeedItem {
  title: string;
  text: string;
  publisher: string;
  url?: string;
}

interface MarketSnapshot {
  metrics: PriceMetrics;
  benchmarkReturn: number;
  docs: Omit<SourceDoc, "id">[];
  mode: "live" | "sample";
}

export interface MarketPack {
  docs: SourceDoc[];
  metrics: PriceMetrics;
  /** NIFTY 50 return over the same 20 trading days. */
  benchmarkReturn: number;
  mode: "live" | "sample";
}

function timed<T>(promise: Promise<T>): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("data timeout")), DATA_TIMEOUT_MS),
    ),
  ]);
}

async function snapshot(stock: StockInfo, provider: MarketDataProvider): Promise<MarketSnapshot> {
  const [prices, benchmarkPrices] = await Promise.all([
    timed(provider.prices(stock.symbol)),
    timed(provider.prices(BENCHMARK.symbol)),
  ]);
  const [news, facts] = await Promise.all([
    timed(provider.news(stock.name)).catch((): NewsItem[] => []),
    timed(provider.fundamentals(stock.symbol)).catch(() => ({})),
  ]);
  const source = provider.mode === "live" ? "Yahoo Finance" : "Sample data (offline)";
  const metrics = computeMetrics(prices);
  const benchmark = computeMetrics(benchmarkPrices);
  const docs = [
    priceDocument("", stock, metrics, benchmark, source),
    fundamentalsDocument("", stock, facts, source),
    ...news.map((item) => newsDocument("", item)),
  ].filter((doc): doc is SourceDoc => doc !== undefined);
  return { metrics, benchmarkReturn: benchmark.horizonReturn, docs, mode: provider.mode };
}

/** Live data first; if it cannot be reached, clearly labelled sample data instead. */
async function cachedSnapshot(
  stock: StockInfo,
  provider: MarketDataProvider,
): Promise<MarketSnapshot> {
  const key = `${provider.mode}:${stock.symbol}`;
  const hit = MARKET_CACHE.get(key);
  if (hit) return hit;
  const fresh = await snapshot(stock, provider).catch((error: unknown) => {
    if (provider.mode === "sample") throw error;
    console.warn(`Live data failed for ${stock.symbol}:`, String(error).slice(0, 160));
    return snapshot(stock, new SampleProvider());
  });
  MARKET_CACHE.set(key, fresh);
  return fresh;
}

/** Turns live feed items into documents, with trust taken from their web address. */
export function feedDocuments(items: FeedItem[]): Omit<SourceDoc, "id">[] {
  return items.map((item) => ({
    kind: "user",
    title: item.title,
    text: item.text || item.title,
    publisher: item.publisher,
    url: item.url,
    publishedAt: new Date().toISOString(),
    trust: trustOf(item.url, item.publisher),
    addedByUser: true,
  }));
}

/** Everything the desk will read about one stock, numbered D1, D2, ... for citations. */
export async function gatherDocuments(
  stock: StockInfo,
  provider: MarketDataProvider,
  feed: FeedItem[],
): Promise<MarketPack> {
  const market = await cachedSnapshot(stock, provider);
  const docs = [...market.docs, ...feedDocuments(feed)].map((doc, index) => ({
    ...doc,
    id: `D${index + 1}`,
  }));
  return {
    docs,
    metrics: market.metrics,
    benchmarkReturn: market.benchmarkReturn,
    mode: market.mode,
  };
}
