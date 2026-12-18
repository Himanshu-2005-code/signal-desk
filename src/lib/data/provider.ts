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

/** A live price snapshot for one symbol, used by the markets board. */
export interface Quote {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  currency?: string;
  /** Whether the exchange is open: "REGULAR", "CLOSED", "PRE", "POST", etc. */
  marketState?: string;
}

/** Where market data comes from. The live provider uses Yahoo Finance; tests use samples. */
export interface MarketDataProvider {
  readonly mode: "live" | "sample";
  prices(symbol: string): Promise<PricePoint[]>;
  news(query: string): Promise<NewsItem[]>;
  fundamentals(symbol: string): Promise<Fundamentals>;
  /** Batch price snapshots for the markets board. */
  quotes(symbols: readonly string[]): Promise<Quote[]>;
}
