/**
 * Citation checking: verifies that every quote an agent cites really appears in an
 * accepted source, and removes any claim that does not. This is the defence against
 * hallucination, run in code after the model answers.
 */
import type { Citation, CitationReport, Claim, SourceDoc } from "./types";

/** Shortest quote accepted as evidence; shorter ones could match almost anything. */
const MIN_QUOTE_LENGTH = 12;

/** Makes text comparable: one kind of quote mark and dash, single spaces, lower case. */
export function normalise(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Checks one citation against the accepted documents.
 *
 * @param citation - The document id and the quote the claim relies on.
 * @param docs - Accepted documents, keyed by id.
 * @returns A human-readable reason the citation fails, or undefined when it is valid.
 */
export function citationProblem(
  citation: Citation,
  docs: Map<string, SourceDoc>,
): string | undefined {
  const doc = docs.get(citation.docId);
  if (!doc) return `Cites ${citation.docId}, which is not an accepted source.`;
  const quote = normalise(citation.quote);
  if (quote.length < MIN_QUOTE_LENGTH) return `Quote from ${citation.docId} is too short to check.`;
  if (!normalise(doc.text).includes(quote)) return `Quote not found in ${citation.docId}.`;
  return undefined;
}

export interface VerifiedClaims {
  claims: Claim[];
  report: CitationReport;
}

/**
 * Keeps only claims whose every citation is real. A claim with no citation, or with any
 * citation that is not word-for-word in an accepted document, counts as a hallucination
 * and is dropped, with the reason recorded.
 *
 * @param claims - The claims a model produced, each with its citations.
 * @param accepted - The documents that passed the manipulation guard.
 * @returns The surviving claims and a report of how many citations checked out.
 */
export function verifyClaims(claims: Claim[], accepted: SourceDoc[]): VerifiedClaims {
  const docs = new Map(accepted.map((doc) => [doc.id, doc]));
  const kept: Claim[] = [];
  const dropped: CitationReport["dropped"] = [];
  let checked = 0;
  let verified = 0;
  for (const claim of claims) {
    const problems = claim.citations.map((citation) => citationProblem(citation, docs));
    checked += claim.citations.length;
    verified += problems.filter((problem) => problem === undefined).length;
    const firstProblem = claim.citations.length === 0 ? "No source cited." : problems.find(Boolean);
    if (firstProblem) dropped.push({ claim: claim.text, reason: firstProblem });
    else kept.push(claim);
  }
  return {
    claims: kept,
    report: { checked, verified, accuracy: checked ? verified / checked : 1, dropped },
  };
}

/** Adds two reports together, e.g. the judge's and each debater's. */
export function mergeReports(reports: CitationReport[]): CitationReport {
  const checked = reports.reduce((sum, report) => sum + report.checked, 0);
  const verified = reports.reduce((sum, report) => sum + report.verified, 0);
  return {
    checked,
    verified,
    accuracy: checked ? verified / checked : 1,
    dropped: reports.flatMap((report) => report.dropped),
  };
}
