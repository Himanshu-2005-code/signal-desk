import { describe, expect, it } from "vitest";
import {
  findRateEvent,
  forecastOf,
  ruleDebate,
  ruleExplanation,
  ruleFindings,
  ruleProbability,
  ruleThesis,
  sentences,
} from "@/lib/agents/rules";
import type { PriceMetrics } from "@/lib/data/metrics";
import { doc, hdfc, reliance } from "./helpers";

const metrics: PriceMetrics = {
  lastClose: 100,
  lastDate: "2026-12-08",
  horizonReturn: 0.05,
  periodReturn: 0.1,
  volatility: 0.2,
  maxDrawdown: -0.08,
};
const priceDoc = doc({
  id: "D1",
  kind: "price",
  trust: "market-data",
  text: "On 2026-12-08, X closed at ₹100.00. Over the last 20 trading days the stock returned +5.0% while the NIFTY 50 returned +1.0%. Over the full period the stock returned +10.0% against +4.0% for the NIFTY 50. Annualised volatility is +20.0%. The largest fall from a peak in this period was -8.0%.",
});
const rbiHike = doc({
  id: "D2",
  trust: "official",
  publisher: "RBI",
  text: "The Reserve Bank of India raised the repo rate by 25 basis points.",
});

describe("rule-based agents", () => {
  it("splits documents into quotable sentences and cites them", () => {
    expect(sentences(priceDoc)).toHaveLength(5);
    const findings = ruleFindings([priceDoc]);
    expect(findings[0]?.citations[0]).toEqual({ docId: "D1", quote: sentences(priceDoc)[0] });
  });

  it("finds rate decisions only in trusted documents", () => {
    expect(findRateEvent([rbiHike])?.hike).toBe(true);
    expect(
      findRateEvent([doc({ trust: "official", text: "RBI cut the repo rate by 25 basis points." })])
        ?.hike,
    ).toBe(false);
    expect(findRateEvent([{ ...rbiHike, trust: "unverified" }])).toBeUndefined();
  });

  it("leans with momentum and against risk", () => {
    expect(ruleProbability(metrics, 0.01, 0)).toBeGreaterThan(0.5);
    expect(ruleProbability({ ...metrics, horizonReturn: -0.05 }, 0.01, 0)).toBeLessThan(0.5);
  });

  it("updates a bank's forecast after a rate hike and says why", () => {
    const before = ruleThesis(hdfc, metrics, 0.01, [priceDoc]);
    const after = ruleThesis(hdfc, metrics, 0.01, [priceDoc, rbiHike]);
    expect(after.forecast.probability).toBeLessThan(before.forecast.probability);
    expect(after.summary).toMatch(/rate hike/);
    expect(after.claims.some((claim) => claim.citations[0]?.docId === "D2")).toBe(true);
  });

  it("ignores a rate hike for sectors that are not rate-sensitive", () => {
    const before = ruleThesis(reliance, metrics, 0.01, [priceDoc]);
    expect(ruleThesis(reliance, metrics, 0.01, [priceDoc, rbiHike]).forecast.probability).toBe(
      before.forecast.probability,
    );
  });

  it("writes a checkable forecast statement", () => {
    expect(forecastOf("outperform", 0.62).statement).toBe(
      "62% chance to beat the NIFTY 50 over the next 4 weeks",
    );
    expect(forecastOf("underperform", 0.55).statement).toMatch(/^55% chance to trail/);
  });

  it("gives three cited sides and a bilingual explanation", () => {
    const debate = ruleDebate([priceDoc], metrics, 0.01);
    expect(debate.map((side) => side.stance)).toEqual(["bull", "bear", "skeptic"]);
    expect(debate.every((side) => side.claims.length === 1)).toBe(true);
    const explanation = ruleExplanation(reliance, ruleThesis(reliance, metrics, 0.01, [priceDoc]));
    expect(explanation.english).toMatch(/not advice/);
    expect(explanation.hindi).toMatch(/सलाह नहीं/);
  });
});
