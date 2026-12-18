import YahooFinance from "yahoo-finance2";
import type { PricePoint } from "./metrics";
import type { Fundamentals, MarketDataProvider, NewsItem, Quote } from "./provider";

const HISTORY_DAYS = 180;
const NEWS_COUNT = 6;
const DAY_MS = 86_400_000;

/** Live NSE data from Yahoo Finance (free, no API key). */
export class YahooProvider implements MarketDataProvider {
  readonly mode = "live" as const;
  private readonly client = new YahooFinance({ suppressNotices: ["yahooSurvey"] });

  async prices(symbol: string): Promise<PricePoint[]> {
    const period1 = new Date(Date.now() - HISTORY_DAYS * DAY_MS);
    const chart = await this.client.chart(symbol, { period1, interval: "1d" });
    return chart.quotes
      .filter((quote) => typeof quote.close === "number")
      .map((quote) => ({
        date: quote.date.toISOString().slice(0, 10),
        close: quote.close as number,
      }));
  }

  async news(query: string): Promise<NewsItem[]> {
    const result = await this.client.search(query, { newsCount: NEWS_COUNT, quotesCount: 0 });
    return result.news.map((item) => ({
      title: item.title,
      publisher: item.publisher,
      url: item.link,
      publishedAt: new Date(item.providerPublishTime).toISOString(),
    }));
  }

  async quotes(symbols: readonly string[]): Promise<Quote[]> {
    if (symbols.length === 0) return [];
    const results = await this.client.quote([...symbols]);
    const list = Array.isArray(results) ? results : [results];
    return list
      .filter((snapshot) => typeof snapshot?.regularMarketPrice === "number")
      .map((snapshot) => ({
        symbol: snapshot.symbol,
        price: snapshot.regularMarketPrice as number,
        change: snapshot.regularMarketChange ?? 0,
        changePercent: snapshot.regularMarketChangePercent ?? 0,
        currency: snapshot.currency,
        marketState: snapshot.marketState,
      }));
  }

  async fundamentals(symbol: string): Promise<Fundamentals> {
    const summary = await this.client.quoteSummary(symbol, {
      modules: ["financialData", "summaryDetail", "assetProfile"],
    });
    return {
      trailingPE: summary.summaryDetail?.trailingPE,
      revenueGrowth: summary.financialData?.revenueGrowth,
      profitMargins: summary.financialData?.profitMargins,
      debtToEquity: summary.financialData?.debtToEquity,
      businessSummary: summary.assetProfile?.longBusinessSummary,
    };
  }
}
