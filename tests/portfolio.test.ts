import { describe, expect, it } from "vitest";
import { RISK_LIMITS } from "@/lib/config";
import { buildPortfolio, type Candidate } from "@/lib/portfolio/risk";

const candidate = (
  symbol: string,
  sector: Candidate["sector"],
  probability = 0.7,
  volatility = 0.2,
): Candidate => ({
  symbol,
  name: symbol,
  sector,
  direction: "outperform",
  probability,
  volatility,
});

describe("risk manager", () => {
  it("respects position, sector and cash limits", () => {
    const portfolio = buildPortfolio([
      candidate("A", "Banking"),
      candidate("B", "Banking"),
      candidate("C", "Banking"),
      candidate("D", "IT"),
      candidate("E", "FMCG"),
    ]);
    for (const position of portfolio.positions)
      expect(position.weight).toBeLessThanOrEqual(RISK_LIMITS.maxPositionWeight);
    expect(portfolio.sectorWeights.Banking).toBeLessThanOrEqual(RISK_LIMITS.maxSectorWeight + 1e-9);
    expect(portfolio.cash).toBeGreaterThanOrEqual(RISK_LIMITS.minCashWeight);
    expect(
      portfolio.positions.reduce((sum, position) => sum + position.weight, 0) + portfolio.cash,
    ).toBeCloseTo(1, 3);
  });

  it("keeps weak or negative forecasts out", () => {
    const portfolio = buildPortfolio([
      candidate("A", "IT", 0.52),
      { ...candidate("B", "IT"), direction: "underperform" },
    ]);
    expect(portfolio.positions).toHaveLength(0);
    expect(portfolio.cash).toBe(1);
    expect(portfolio.notes.join(" ")).toMatch(/did not qualify/);
  });

  it("stress-tests and stays within the drawdown limit", () => {
    const portfolio = buildPortfolio([
      candidate("A", "IT"),
      candidate("B", "Banking"),
      candidate("C", "Automobile"),
    ]);
    expect(portfolio.stress).toHaveLength(4);
    expect(-portfolio.worstLoss).toBeLessThanOrEqual(RISK_LIMITS.maxDrawdown + 1e-9);
  });

  it("scales positions down when a stress loss would break the limit", () => {
    const many = ["A", "B", "C", "D", "E", "F"].map((symbol, index) =>
      candidate(
        symbol,
        (
          ["Banking", "Financial Services", "Automobile", "Infrastructure", "IT", "Metals"] as const
        )[index] ?? "IT",
        0.8,
        0.12,
      ),
    );
    const portfolio = buildPortfolio(many);
    expect(-portfolio.worstLoss).toBeLessThanOrEqual(RISK_LIMITS.maxDrawdown + 1e-9);
    expect(
      portfolio.positions.every((position) => position.stopLoss === RISK_LIMITS.stopLoss),
    ).toBe(true);
  });

  it("gives bigger weights to stronger, calmer forecasts", () => {
    const portfolio = buildPortfolio([
      candidate("CALM", "IT", 0.65, 0.15),
      candidate("WILD", "FMCG", 0.6, 0.5),
    ]);
    const weight = (symbol: string) =>
      portfolio.positions.find((position) => position.symbol === symbol)?.weight ?? 0;
    expect(weight("CALM")).toBeGreaterThan(weight("WILD"));
  });
});
