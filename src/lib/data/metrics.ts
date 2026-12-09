/** Trading days in about four weeks, the forecast horizon. */
export const DAYS_IN_HORIZON = 20;
const TRADING_DAYS_PER_YEAR = 252;

export interface PriceMetrics {
  lastClose: number;
  lastDate: string;
  /** Return over the last 20 trading days, as a fraction (0.05 = +5%). */
  horizonReturn: number;
  /** Return over the whole period fetched. */
  periodReturn: number;
  /** Annualised volatility of daily returns, as a fraction. */
  volatility: number;
  /** Largest fall from a peak during the period, as a negative fraction. */
  maxDrawdown: number;
}

export interface PricePoint {
  date: string;
  close: number;
}

/** Simple return between two prices. */
export function simpleReturn(from: number, to: number): number {
  return from === 0 ? 0 : to / from - 1;
}

function dailyReturns(closes: number[]): number[] {
  return closes.slice(1).map((close, index) => simpleReturn(closes[index] ?? close, close));
}

function standardDeviation(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance =
    values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

/**
 * Largest peak-to-trough fall during the series.
 *
 * @param closes - Closing prices in date order.
 * @returns The worst drawdown as a negative fraction, or 0 if prices never fell.
 */
export function maxDrawdown(closes: number[]): number {
  let peak = closes[0] ?? 0;
  let worst = 0;
  for (const close of closes) {
    peak = Math.max(peak, close);
    worst = Math.min(worst, simpleReturn(peak, close));
  }
  return worst;
}

/**
 * Works out the numbers the desk reasons about from a series of closing prices.
 *
 * @param points - Daily closes in date order. At least two are required.
 * @returns Last close, horizon and period returns, annualised volatility and max drawdown.
 */
export function computeMetrics(points: PricePoint[]): PriceMetrics {
  if (points.length < 2) throw new Error("Need at least two prices to compute metrics.");
  const closes = points.map((point) => point.close);
  const last = points[points.length - 1] as PricePoint;
  const horizonStart = closes[Math.max(0, closes.length - 1 - DAYS_IN_HORIZON)] as number;
  return {
    lastClose: last.close,
    lastDate: last.date,
    horizonReturn: simpleReturn(horizonStart, last.close),
    periodReturn: simpleReturn(closes[0] as number, last.close),
    volatility: standardDeviation(dailyReturns(closes)) * Math.sqrt(TRADING_DAYS_PER_YEAR),
    maxDrawdown: maxDrawdown(closes),
  };
}

/** Formats a fraction as a signed percentage, e.g. 0.0321 -> "+3.2%". */
export function formatPercent(fraction: number): string {
  const percent = (fraction * 100).toFixed(1);
  return fraction > 0 ? `+${percent}%` : `${percent}%`;
}

/** Formats rupees the Indian way, e.g. 1412.3 -> "₹1,412.30". */
export function formatRupees(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
