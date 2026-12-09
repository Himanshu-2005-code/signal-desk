import { describe, expect, it } from "vitest";
import {
  computeMetrics,
  formatPercent,
  formatRupees,
  maxDrawdown,
  simpleReturn,
} from "@/lib/data/metrics";

const prices = (closes: number[]) =>
  closes.map((close, index) => ({ date: `2026-11-${String(index + 1).padStart(2, "0")}`, close }));

describe("price metrics", () => {
  it("computes simple returns safely", () => {
    expect(simpleReturn(100, 110)).toBeCloseTo(0.1);
    expect(simpleReturn(0, 10)).toBe(0);
  });

  it("finds the largest fall from a peak", () => {
    expect(maxDrawdown([100, 120, 90, 130])).toBeCloseTo(-0.25);
    expect(maxDrawdown([100, 110, 120])).toBe(0);
  });

  it("summarises a price series", () => {
    const metrics = computeMetrics(prices([100, 102, 101, 105]));
    expect(metrics.lastClose).toBe(105);
    expect(metrics.lastDate).toBe("2026-11-04");
    expect(metrics.periodReturn).toBeCloseTo(0.05);
    expect(metrics.volatility).toBeGreaterThan(0);
  });

  it("needs at least two prices", () => {
    expect(() => computeMetrics(prices([100]))).toThrow();
  });

  it("formats percentages and rupees", () => {
    expect(formatPercent(0.0321)).toBe("+3.2%");
    expect(formatPercent(-0.05)).toBe("-5.0%");
    expect(formatRupees(1412.3)).toBe("₹1,412.30");
  });
});
