/** Paper-portfolio limits. Every position the risk manager builds must respect all of them. */
export const RISK_LIMITS = {
  /** Largest share of the portfolio in one stock. */
  maxPositionWeight: 0.2,
  /** Largest share of the portfolio in one sector. */
  maxSectorWeight: 0.35,
  /** Cash always kept aside. */
  minCashWeight: 0.1,
  /** Only forecasts at least this likely to beat the benchmark get a position. */
  minProbability: 0.55,
  /** Each position is closed if it falls this far from entry (paper stop-loss). */
  stopLoss: 0.08,
  /** The worst stress-test loss the whole portfolio may show. */
  maxDrawdown: 0.12,
} as const;

/** Forecast probabilities are kept inside this band so the desk is never confidently wrong. */
export const PROBABILITY_BAND = { min: 0.2, max: 0.8 } as const;

export const FORECAST_HORIZON_WEEKS = 4;

/**
 * Time budget for all model calls in one analysis, in milliseconds. Kept well
 * under the serverless function limit so that if Gemini is slow or overloaded,
 * the desk abandons the AI and finishes with its cited rule-based agents inside
 * the request, instead of hanging until the function is killed.
 */
export const AI_BUDGET_MS = 45_000;

/** The disclosure shown with every output. */
export const DISCLOSURE =
  "Educational research only, not investment advice. Paper trades only: no real money is used. " +
  "Markets carry risk and past performance does not guarantee future results. " +
  "Talk to a SEBI-registered adviser before investing.";
