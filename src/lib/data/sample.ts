import type { PricePoint } from "./metrics";
import type { Fundamentals, MarketDataProvider, NewsItem, Quote } from "./provider";

const SAMPLE_DAYS = 120;

/** Turns a symbol into a stable seed, so each stock always gets the same sample prices. */
function seedFrom(text: string): number {
  return [...text].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 7);
}

/** Small deterministic random generator (mulberry32). */
function randomFrom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Offline sample data, clearly labelled as "sample" everywhere it is shown.
 * Used for tests and as a fallback when live data cannot be reached.
 */
export class SampleProvider implements MarketDataProvider {
  readonly mode = "sample" as const;

  async prices(symbol: string): Promise<PricePoint[]> {
    const random = randomFrom(seedFrom(symbol));
    const start = Date.UTC(2026, 7, 1);
    let close = 500 + random() * 2500;
    return Array.from({ length: SAMPLE_DAYS }, (_, day) => {
      close *= 1 + (random() - 0.48) * 0.03;
      const date = new Date(start + day * 86_400_000).toISOString().slice(0, 10);
      return { date, close: Math.round(close * 100) / 100 };
    });
  }

  async news(query: string): Promise<NewsItem[]> {
    return [
      {
        title: `${query} quarterly results: revenue in line with estimates (sample headline)`,
        publisher: "Sample Wire",
        url: "https://example.com/sample-results",
        publishedAt: "2026-11-20T09:00:00.000Z",
      },
    ];
  }

  async fundamentals(): Promise<Fundamentals> {
    return { trailingPE: 24.5, revenueGrowth: 0.09, profitMargins: 0.12, debtToEquity: 45 };
  }

  async quotes(symbols: readonly string[]): Promise<Quote[]> {
    return Promise.all(
      symbols.map(async (symbol) => {
        const prices = await this.prices(symbol);
        const last = prices.at(-1)?.close ?? 0;
        const prev = prices.at(-2)?.close ?? last;
        const change = Math.round((last - prev) * 100) / 100;
        const changePercent = prev === 0 ? 0 : (change / prev) * 100;
        return {
          symbol,
          price: last,
          change,
          changePercent: Math.round(changePercent * 100) / 100,
          currency: "INR",
          marketState: "CLOSED",
        };
      }),
    );
  }
}
