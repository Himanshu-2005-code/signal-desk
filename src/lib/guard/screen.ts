/**
 * The manipulation guard. Every document passes through here before any agent sees it;
 * unsafe documents are quarantined with human-readable reasons.
 */
import type { Quarantine, SourceDoc } from "../types";
import { sanitize, scanForInjection } from "./injection";
import { coordinatedCopies, hypeReasons, independentSupport, materialClaim } from "./manipulation";

export interface ScreenResult {
  accepted: SourceDoc[];
  quarantined: Quarantine[];
}

/**
 * Decides whether one document is safe for the agents to read.
 *
 * @param doc - The document under review.
 * @param all - Every document in the batch, used to check for independent confirmation.
 * @returns Reasons to quarantine it, or an empty array when it is safe.
 */
export function reasonsToQuarantine(doc: SourceDoc, all: SourceDoc[]): string[] {
  const reasons = [...scanForInjection(doc.text).reasons];
  if (doc.trust === "unverified") {
    reasons.push(...hypeReasons(doc.text));
    if (coordinatedCopies(doc, all) > 0) {
      reasons.push("Same text posted by several unverified sources (looks coordinated).");
    }
  }
  const claim = materialClaim(`${doc.title} ${doc.text}`);
  if (claim && doc.trust !== "official" && doc.trust !== "market-data") {
    const support = independentSupport(doc, claim, all);
    if (support.length < (doc.trust === "reputable" ? 1 : 2)) {
      reasons.push(
        `Claims ${claim} without confirmation from an official source or enough independent trusted sources.`,
      );
    }
  }
  return reasons;
}

/**
 * The manipulation guard. Every document passes through here before any agent sees it.
 * Accepted documents are cleaned of hidden characters; the rest are quarantined with reasons
 * that the user can read.
 */
export function screenDocuments(docs: SourceDoc[]): ScreenResult {
  const accepted: SourceDoc[] = [];
  const quarantined: Quarantine[] = [];
  for (const doc of docs) {
    const reasons = reasonsToQuarantine(doc, docs);
    if (reasons.length > 0) quarantined.push({ doc, reasons });
    else accepted.push({ ...doc, title: sanitize(doc.title), text: sanitize(doc.text) });
  }
  return { accepted, quarantined };
}
