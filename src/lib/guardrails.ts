/**
 * Output guardrails: strips promises of returns and calls to trade from any text shown
 * to the user, and keeps forecast probabilities inside a calibrated band.
 */
import { PROBABILITY_BAND } from "./config";

/** Words that promise returns or push people to trade. They never reach the user. */
const BANNED_PHRASES: { pattern: RegExp; replacement: string }[] = [
  // Only real promises: "no guaranteed returns" is a warning and stays as it is.
  {
    pattern: /(?<!\b(?:no|not|never|without) )\bguaranteed? (returns?|profits?|gains?)\b/gi,
    replacement: "possible $1",
  },
  {
    pattern: /(?<!\b(?:no|not|never) )\b(sure[- ]?shot|risk[- ]?free)\b/gi,
    replacement: "speculative",
  },
  {
    pattern: /\b(you should|you must) (buy|sell)\b/gi,
    replacement: "the paper portfolio models a position to",
  },
  { pattern: /\b(strong )?(buy|sell) (now|today|immediately)\b/gi, replacement: "watch" },
];

/**
 * Removes promises of returns and calls to trade from any text shown to the user.
 *
 * @param text - Model-generated text that may contain banned phrases.
 * @returns The text with promises softened and trade calls neutralised.
 */
export function applyGuardrails(text: string): string {
  return BANNED_PHRASES.reduce(
    (result, rule) => result.replace(rule.pattern, rule.replacement),
    text,
  );
}

/**
 * Keeps a probability inside the allowed band, so no forecast is overconfident.
 *
 * @param probability - A raw probability, possibly outside 0.2–0.8 or not a number.
 * @returns The probability clamped to the calibrated band (0.5 if it is not a number).
 */
export function calibrate(probability: number): number {
  if (!Number.isFinite(probability)) return 0.5;
  return Math.min(PROBABILITY_BAND.max, Math.max(PROBABILITY_BAND.min, probability));
}
