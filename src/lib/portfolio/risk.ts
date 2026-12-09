/**
 * The risk manager: turns the desk's forecasts into a long-only paper portfolio that
 * respects position, sector, cash and drawdown limits, then stress-tests it.
 */
import { RISK_LIMITS } from "../config";
import type { Direction, Sector } from "../types";
import { shockFor, STRESS_SCENARIOS } from "./scenarios";

/** One analysed stock, as the risk manager needs it. */
export interface Candidate {
  symbol: string;
  name: string;
  sector: Sector;
  direction: Direction;
  probability: number;
  volatility: number;
}

export interface Position {
  symbol: string;
  name: string;
  sector: Sector;
  weight: number;
  probability: number;
  stopLoss: number;
}

export interface StressResult {
  scenario: string;
  /** Portfolio change under the shock, as a fraction (negative is a loss). */
  change: number;
}

export interface Portfolio {
  positions: Position[];
  cash: number;
  sectorWeights: Partial<Record<Sector, number>>;
  stress: StressResult[];
  worstLoss: number;
  /** True when positions were cut so the worst stress loss stays inside the drawdown limit. */
  scaledDown: boolean;
  notes: string[];
}

const MIN_VOLATILITY = 0.1;
const round = (value: number) => Math.round(value * 10_000) / 10_000;
/** Weights are rounded down, so rounding can never push a position or sector over its limit. */
const roundDown = (value: number) => Math.floor(value * 10_000) / 10_000;

/** Risk-adjusted edge: how far above a coin flip, per unit of volatility. */
function edge(candidate: Candidate): number {
  return (candidate.probability - 0.5) / Math.max(MIN_VOLATILITY, candidate.volatility);
}

function eligible(candidates: Candidate[]): Candidate[] {
  return candidates.filter(
    (candidate) =>
      candidate.direction === "outperform" && candidate.probability >= RISK_LIMITS.minProbability,
  );
}

/**
 * Sizes by edge, then caps each position, then caps each sector. Leftover money stays in cash.
 *
 * @param candidates - Analysed stocks; only those forecast to outperform are considered.
 * @returns A map from stock symbol to its target portfolio weight.
 */
export function sizePositions(candidates: Candidate[]): Map<string, number> {
  const picks = eligible(candidates);
  const investable = 1 - RISK_LIMITS.minCashWeight;
  const totalEdge = picks.reduce((sum, candidate) => sum + edge(candidate), 0);
  const weights = new Map(
    picks.map((candidate) => [
      candidate.symbol,
      Math.min(RISK_LIMITS.maxPositionWeight, (investable * edge(candidate)) / totalEdge),
    ]),
  );
  for (const sector of new Set(picks.map((candidate) => candidate.sector))) {
    const members = picks.filter((candidate) => candidate.sector === sector);
    const sectorWeight = members.reduce(
      (sum, candidate) => sum + (weights.get(candidate.symbol) ?? 0),
      0,
    );
    if (sectorWeight <= RISK_LIMITS.maxSectorWeight) continue;
    const factor = RISK_LIMITS.maxSectorWeight / sectorWeight;
    for (const member of members)
      weights.set(member.symbol, (weights.get(member.symbol) ?? 0) * factor);
  }
  return weights;
}

/** Runs every stress scenario against the positions and returns the portfolio change for each. */
export function stressTest(positions: Position[]): StressResult[] {
  return STRESS_SCENARIOS.map((scenario) => ({
    scenario: scenario.name,
    change: round(
      positions.reduce(
        (sum, position) => sum + position.weight * shockFor(scenario, position.sector),
        0,
      ),
    ),
  }));
}

function sectorTotals(positions: Position[]): Partial<Record<Sector, number>> {
  const totals: Partial<Record<Sector, number>> = {};
  for (const position of positions)
    totals[position.sector] = round((totals[position.sector] ?? 0) + position.weight);
  return totals;
}

/**
 * Builds a paper portfolio that respects every limit in RISK_LIMITS, then stress-tests it.
 * If the worst scenario would lose more than the drawdown limit, all positions are scaled down.
 *
 * @param candidates - Every stock the desk has analysed, with its forecast and volatility.
 * @returns A paper portfolio: positions, cash, sector weights, stress results and notes.
 */
export function buildPortfolio(candidates: Candidate[]): Portfolio {
  const weights = sizePositions(candidates);
  let positions: Position[] = eligible(candidates).map((candidate) => ({
    symbol: candidate.symbol,
    name: candidate.name,
    sector: candidate.sector,
    weight: roundDown(weights.get(candidate.symbol) ?? 0),
    probability: candidate.probability,
    stopLoss: RISK_LIMITS.stopLoss,
  }));
  const worstBefore = Math.min(0, ...stressTest(positions).map((result) => result.change));
  const scaledDown = -worstBefore > RISK_LIMITS.maxDrawdown;
  if (scaledDown) {
    const factor = RISK_LIMITS.maxDrawdown / -worstBefore;
    positions = positions.map((position) => ({
      ...position,
      weight: roundDown(position.weight * factor),
    }));
  }
  const stress = stressTest(positions);
  const invested = positions.reduce((sum, position) => sum + position.weight, 0);
  return {
    positions,
    cash: round(1 - invested),
    sectorWeights: sectorTotals(positions),
    stress,
    worstLoss: Math.min(0, ...stress.map((result) => result.change)),
    scaledDown,
    notes: portfolioNotes(candidates, positions, scaledDown),
  };
}

function portfolioNotes(
  candidates: Candidate[],
  positions: Position[],
  scaledDown: boolean,
): string[] {
  const skipped = candidates.length - positions.length;
  return [
    `Long-only paper portfolio: stocks need at least a ${Math.round(RISK_LIMITS.minProbability * 100)}% chance to beat the NIFTY 50.`,
    ...(skipped > 0 ? [`${skipped} analysed stock(s) did not qualify and stay out.`] : []),
    ...(scaledDown
      ? ["Positions were scaled down so the worst stress test stays within the drawdown limit."]
      : []),
    `Every position has a paper stop-loss at -${Math.round(RISK_LIMITS.stopLoss * 100)}%.`,
  ];
}
