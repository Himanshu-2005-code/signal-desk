/**
 * Rules for spotting market manipulation: rumour and hype language, coordinated copies,
 * and market-moving claims that need independent confirmation.
 */
import type { SourceDoc } from "../types";

/** Words typical of rumours, pump-and-dump hype and unverified tips. */
const HYPE_PATTERNS: RegExp[] = [
  /\b(guaranteed|sure[- ]?shot|risk[- ]?free|can'?t lose|100% (profit|return|sure))\b/i,
  /\b(multibagger|to the moon|rocket|jackpot|next big thing)\b/i,
  /\b(buy|sell) (now|immediately|before it'?s too late)\b/i,
  /\b(insider|secret) (tip|info|news|source)\b/i,
  /\b(rumou?r|unconfirmed|whatsapp forward|telegram group|sources say)\b/i,
  /!!!|🚀/,
];

/**
 * Claims that would move a price a lot if true. They need an official source,
 * or two independent reputable sources, before the agents may use them.
 */
const MATERIAL_CLAIMS: { label: string; pattern: RegExp }[] = [
  {
    label: "fraud or accounting irregularity",
    pattern: /\b(fraud|scam|irregularit|forensic audit|misstat|embezzl|money laundering)/i,
  },
  {
    label: "raid, arrest or investigation",
    pattern: /\b(raid|arrest|probe|investigation|ED |CBI|SEBI (order|ban))/i,
  },
  { label: "default or insolvency", pattern: /\b(default|insolven|bankrupt|NCLT)/i },
  {
    label: "takeover or merger",
    pattern: /\b(takeover|acquisition|acquire|merger|buyout|delist)/i,
  },
  {
    label: "top management exit",
    pattern: /\b(CEO|CFO|chairman|MD) (resign|quits|steps down|exit)/i,
  },
];

/** Reasons a text reads like hype or a rumour, or an empty array when it does not. */
export function hypeReasons(text: string): string[] {
  return HYPE_PATTERNS.some((pattern) => pattern.test(text))
    ? ["Uses hype or rumour language typical of tips and pump-and-dump posts."]
    : [];
}

/** Which market-moving claim a document makes, if any. */
export function materialClaim(text: string): string | undefined {
  return MATERIAL_CLAIMS.find((claim) => claim.pattern.test(text))?.label;
}

/** Publisher names, lower-cased, of other trusted documents that make the same kind of claim. */
export function independentSupport(doc: SourceDoc, label: string, others: SourceDoc[]): string[] {
  const publishers = others
    .filter((other) => other.id !== doc.id && other.trust !== "unverified")
    .filter((other) => materialClaim(other.text) === label)
    .map((other) => other.publisher.trim().toLowerCase())
    .filter((publisher) => publisher !== doc.publisher.trim().toLowerCase());
  return [...new Set(publishers)];
}

/** Several near-identical documents from different unverified sources: a sign of coordinated hype. */
export function coordinatedCopies(doc: SourceDoc, others: SourceDoc[]): number {
  const fingerprint = normaliseForCompare(doc.text);
  if (fingerprint.length < 20) return 0;
  return others.filter(
    (other) =>
      other.id !== doc.id &&
      other.trust === "unverified" &&
      normaliseForCompare(other.text) === fingerprint,
  ).length;
}

function normaliseForCompare(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
