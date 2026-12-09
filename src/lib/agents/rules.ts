import { FORECAST_HORIZON_WEEKS } from "../config";
import { calibrate } from "../guardrails";
import type { PriceMetrics } from "../data/metrics";
import { BENCHMARK } from "../data/universe";
import type {
  Argument,
  Claim,
  Direction,
  Explanation,
  SourceDoc,
  StockInfo,
  Thesis,
} from "../types";

/** Sectors that usually suffer when interest rates rise. */
const RATE_SENSITIVE = new Set(["Banking", "Financial Services", "Automobile", "Infrastructure"]);
const RATE_HIKE =
  /\b(repo rate|policy rate|interest rate)s?\b.*\b(hike|hikes|raised?|raises|increase[sd]?)\b|\b(hike|raise[sd]?|increase[sd]?)\b.*\b(repo rate|policy rate|interest rate)s?\b/i;
const RATE_CUT =
  /\b(repo rate|policy rate|interest rate)s?\b.*\b(cut|cuts|lowered|reduce[sd]?)\b|\b(cut|lower(ed)?|reduce[sd]?)\b.*\b(repo rate|policy rate|interest rate)s?\b/i;
const SHOCK_SHIFT = 0.07;

/** Splits a document into sentences that can be quoted exactly. */
export function sentences(doc: SourceDoc): string[] {
  return doc.text.split(/(?<=\.)\s+/).filter((sentence) => sentence.length >= 12);
}

function claimFrom(doc: SourceDoc, sentence: string, text = sentence): Claim {
  return { text, citations: [{ docId: doc.id, quote: sentence }] };
}

/** Researcher without AI: every price fact and every accepted headline becomes a cited finding. */
export function ruleFindings(docs: SourceDoc[]): Claim[] {
  return docs.flatMap((doc) =>
    sentences(doc)
      .slice(0, 3)
      .map((sentence) => claimFrom(doc, sentence)),
  );
}

/** A rate decision among the accepted documents, if any. */
export function findRateEvent(docs: SourceDoc[]): { doc: SourceDoc; hike: boolean } | undefined {
  for (const doc of docs) {
    if (doc.trust === "unverified") continue;
    if (RATE_HIKE.test(doc.text)) return { doc, hike: true };
    if (RATE_CUT.test(doc.text)) return { doc, hike: false };
  }
  return undefined;
}

/** Probability that the stock beats the benchmark, from relative momentum and risk. */
export function ruleProbability(
  stock: PriceMetrics,
  benchmark: number,
  rateEffect: number,
): number {
  const relative = stock.horizonReturn - benchmark;
  const momentum = Math.max(-0.15, Math.min(0.15, relative * 2));
  const riskPenalty = stock.volatility > 0.35 ? 0.03 : 0;
  return 0.5 + momentum - riskPenalty + rateEffect;
}

function rateEffectFor(stock: StockInfo, docs: SourceDoc[]): number {
  const event = findRateEvent(docs);
  if (!event || !RATE_SENSITIVE.has(stock.sector)) return 0;
  return event.hike ? -SHOCK_SHIFT : SHOCK_SHIFT;
}

/** Judge without AI: a calibrated forecast with its reasons cited. */
export function ruleThesis(
  stock: StockInfo,
  metrics: PriceMetrics,
  benchmarkReturn: number,
  docs: SourceDoc[],
): Thesis {
  const beat = calibrate(ruleProbability(metrics, benchmarkReturn, rateEffectFor(stock, docs)));
  const direction: Direction = beat >= 0.5 ? "outperform" : "underperform";
  const probability = direction === "outperform" ? beat : 1 - beat;
  const event = findRateEvent(docs);
  const claims = ruleFindings(docs.filter((doc) => doc.kind === "price")).slice(0, 2);
  if (event) claims.push(claimFrom(event.doc, sentences(event.doc)[0] ?? event.doc.text));
  return {
    forecast: forecastOf(direction, probability),
    summary: ruleSummary(stock, metrics, benchmarkReturn, event),
    claims,
    risks: ["Momentum can reverse quickly.", "Market-wide news can move all stocks together."],
  };
}

function ruleSummary(
  stock: StockInfo,
  metrics: PriceMetrics,
  benchmarkReturn: number,
  event: { hike: boolean } | undefined,
): string {
  const lead = metrics.horizonReturn >= benchmarkReturn ? "has beaten" : "has lagged";
  const shock = event
    ? ` A ${event.hike ? "rate hike" : "rate cut"} was reported${RATE_SENSITIVE.has(stock.sector) ? `, which matters for ${stock.sector} stocks` : ""}.`
    : "";
  return `${stock.name} ${lead} the ${BENCHMARK.name} over the last month, and recent momentum often carries on for a few weeks.${shock} The rule-based model uses momentum and volatility only, so confidence is kept modest.`;
}

/** Builds a Forecast and a checkable one-line statement from a direction and probability. */
export function forecastOf(direction: Direction, probability: number) {
  const percent = Math.round(probability * 100);
  const verb = direction === "outperform" ? "beat" : "trail";
  return {
    direction,
    probability,
    horizonWeeks: FORECAST_HORIZON_WEEKS,
    benchmark: BENCHMARK.name,
    statement: `${percent}% chance to ${verb} the ${BENCHMARK.name} over the next ${FORECAST_HORIZON_WEEKS} weeks`,
  };
}

/** Debate without AI: the evidence for, against, and doubts about it. */
export function ruleDebate(
  docs: SourceDoc[],
  metrics: PriceMetrics,
  benchmarkReturn: number,
): Argument[] {
  const price = docs.find((doc) => doc.kind === "price");
  const facts = price ? sentences(price) : [];
  const cite = (index: number) => (price && facts[index] ? [claimFrom(price, facts[index])] : []);
  const ahead = metrics.horizonReturn >= benchmarkReturn;
  return [
    {
      stance: "bull",
      summary: ahead ? "Recent momentum is ahead of the index." : "The recent dip could reverse.",
      claims: cite(1),
    },
    {
      stance: "bear",
      summary: ahead ? "Gains may already be priced in." : "The stock is lagging the index.",
      claims: cite(ahead ? 4 : 1),
    },
    {
      stance: "skeptic",
      summary: "One month of prices is a small sample; volatility makes any call uncertain.",
      claims: cite(3),
    },
  ];
}

/** Plain-English and Hindi explanation of a thesis, without any AI. */
export function ruleExplanation(stock: StockInfo, thesis: Thesis): Explanation {
  const percent = Math.round(thesis.forecast.probability * 100);
  const direction = thesis.forecast.direction === "outperform" ? "do better than" : "do worse than";
  return {
    english: `Our research desk thinks there is a ${percent}% chance that ${stock.name} will ${direction} the NIFTY 50 (a basket of India's 50 biggest companies) over the next 4 weeks. This is a probability, not a promise: it can easily go the other way. This is education, not advice, and only paper money is used.`,
    hindi: `हमारी रिसर्च डेस्क के अनुसार ${stock.name} के अगले 4 हफ़्तों में NIFTY 50 से ${thesis.forecast.direction === "outperform" ? "बेहतर" : "कमज़ोर"} प्रदर्शन करने की संभावना ${percent}% है। यह एक संभावना है, वादा नहीं। यह केवल शिक्षा के लिए है, निवेश सलाह नहीं, और केवल काग़ज़ी पैसे का उपयोग होता है।`,
  };
}
