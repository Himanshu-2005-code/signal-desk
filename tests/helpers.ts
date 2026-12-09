import { gatherDocuments, type FeedItem } from "@/lib/data/market";
import { SampleProvider } from "@/lib/data/sample";
import { findStock } from "@/lib/data/universe";
import type { SourceDoc, StockInfo } from "@/lib/types";

export const reliance = findStock("RELIANCE.NS") as StockInfo;
export const hdfc = findStock("HDFCBANK.NS") as StockInfo;

export function doc(overrides: Partial<SourceDoc> = {}): SourceDoc {
  return {
    id: "D1",
    kind: "news",
    title: "Company reports steady quarter",
    text: "Company reports steady quarter with revenue up 8% year on year.",
    publisher: "Reuters",
    url: "https://www.reuters.com/markets/story",
    trust: "reputable",
    ...overrides,
  };
}

/** Offline market pack for a stock, with optional live feed items. */
export function samplePack(stock: StockInfo = reliance, feed: FeedItem[] = []) {
  return gatherDocuments(stock, new SampleProvider(), feed);
}
