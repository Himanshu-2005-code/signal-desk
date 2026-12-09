import type { PricePoint } from "./metrics";

export interface NewsItem {
  title: string;
  publisher: string;
  url: string;
  publishedAt: string;
}

export interface Fundamentals {
  trailingPE?: number;
  revenueGrowth?: number;
  profitMargins?: number;
  debtToEquity?: number;
  businessSummary?: string;
}

/** Where market data comes from. The live provider uses Yahoo Finance; tests use samples. */
export interface MarketDataProvider {
  readonly mode: "live" | "sample";
  prices(symbol: string): Promise<PricePoint[]>;
  news(query: string): Promise<NewsItem[]>;
  fundamentals(symbol: string): Promise<Fundamentals>;
}
