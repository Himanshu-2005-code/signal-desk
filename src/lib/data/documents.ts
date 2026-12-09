import { trustOf } from "../guard/trust";
import type { SourceDoc, StockInfo } from "../types";
import { formatPercent, formatRupees, type PriceMetrics } from "./metrics";
import type { Fundamentals, NewsItem } from "./provider";

const SUMMARY_LIMIT = 700;

/** Price facts written as plain sentences, so agents can quote them exactly. */
export function priceDocument(
  id: string,
  stock: StockInfo,
  metrics: PriceMetrics,
  benchmark: PriceMetrics,
  source: string,
): SourceDoc {
  const text = [
    `On ${metrics.lastDate}, ${stock.name} (${stock.symbol}) closed at ${formatRupees(metrics.lastClose)}.`,
    `Over the last 20 trading days the stock returned ${formatPercent(metrics.horizonReturn)} while the NIFTY 50 returned ${formatPercent(benchmark.horizonReturn)}.`,
    `Over the full period the stock returned ${formatPercent(metrics.periodReturn)} against ${formatPercent(benchmark.periodReturn)} for the NIFTY 50.`,
    `Annualised volatility is ${formatPercent(metrics.volatility)}.`,
    `The largest fall from a peak in this period was ${formatPercent(metrics.maxDrawdown)}.`,
  ].join(" ");
  return {
    id,
    kind: "price",
    title: `${stock.symbol} price history and NIFTY 50 comparison`,
    text,
    publisher: source,
    url: `https://finance.yahoo.com/quote/${encodeURIComponent(stock.symbol)}`,
    publishedAt: metrics.lastDate,
    trust: "market-data",
  };
}

/** Valuation and business facts, when the data provider has them. */
export function fundamentalsDocument(
  id: string,
  stock: StockInfo,
  facts: Fundamentals,
  source: string,
): SourceDoc | undefined {
  const sentences = [
    facts.trailingPE !== undefined && `The trailing P/E ratio is ${facts.trailingPE.toFixed(1)}.`,
    facts.revenueGrowth !== undefined &&
      `Revenue growth (year on year) is ${formatPercent(facts.revenueGrowth)}.`,
    facts.profitMargins !== undefined &&
      `The profit margin is ${formatPercent(facts.profitMargins)}.`,
    facts.debtToEquity !== undefined && `Debt to equity is ${facts.debtToEquity.toFixed(1)}.`,
    facts.businessSummary && `Business: ${facts.businessSummary.slice(0, SUMMARY_LIMIT)}`,
  ].filter((sentence): sentence is string => Boolean(sentence));
  if (sentences.length === 0) return undefined;
  return {
    id,
    kind: "fundamentals",
    title: `${stock.name} valuation and business profile`,
    text: sentences.join(" "),
    publisher: source,
    url: `https://finance.yahoo.com/quote/${encodeURIComponent(stock.symbol)}/key-statistics`,
    trust: "market-data",
  };
}

/** One news headline as a document; its trust comes from the publisher and web address. */
export function newsDocument(id: string, item: NewsItem): SourceDoc {
  return {
    id,
    kind: "news",
    title: item.title,
    text: item.title,
    publisher: item.publisher,
    url: item.url,
    publishedAt: item.publishedAt,
    trust: trustOf(item.url, item.publisher),
  };
}
