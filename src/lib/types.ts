/**
 * Shared domain types. Every claim the desk makes must point at a SourceDoc,
 * and every SourceDoc carries where it came from and how far it can be trusted.
 */

/** How much a source can be trusted, from strongest to weakest. */
export type TrustLevel = "official" | "market-data" | "reputable" | "unverified";

export type DocKind = "price" | "fundamentals" | "profile" | "news" | "filing" | "user";

export interface SourceDoc {
  /** Short stable id used in citations, such as "D3". */
  id: string;
  kind: DocKind;
  title: string;
  /** Full text the agents may quote. Citations must match this text. */
  text: string;
  /** Human-readable provider, such as "Yahoo Finance" or "Reuters". */
  publisher: string;
  url?: string;
  /** ISO date-time, when known. */
  publishedAt?: string;
  trust: TrustLevel;
  /** True when a person added it live through the feed. */
  addedByUser?: boolean;
}

/** Why the guard kept a document out of the agents' reach. */
export interface Quarantine {
  doc: SourceDoc;
  reasons: string[];
}

/** A pointer from a claim to the exact passage that supports it. */
export interface Citation {
  docId: string;
  quote: string;
}

export interface Claim {
  text: string;
  citations: Citation[];
}

export type Stance = "bull" | "bear" | "skeptic";

export interface Argument {
  stance: Stance;
  summary: string;
  claims: Claim[];
}

export type Direction = "outperform" | "underperform";

export interface Forecast {
  direction: Direction;
  /** Probability that the direction is right, between 0 and 1. */
  probability: number;
  horizonWeeks: number;
  benchmark: string;
  /** A sentence a reader can check later, e.g. "62% to beat the NIFTY 50 in 4 weeks". */
  statement: string;
}

export interface Thesis {
  forecast: Forecast;
  summary: string;
  claims: Claim[];
  risks: string[];
}

export interface CitationReport {
  checked: number;
  verified: number;
  /** Share of citations whose quote really exists in an accepted document (0 to 1). */
  accuracy: number;
  dropped: { claim: string; reason: string }[];
}

export interface StockInfo {
  symbol: string;
  name: string;
  sector: Sector;
}

export type Sector =
  | "Energy"
  | "IT"
  | "Banking"
  | "Financial Services"
  | "FMCG"
  | "Automobile"
  | "Pharma"
  | "Telecom"
  | "Metals"
  | "Infrastructure";

export interface Analysis {
  stock: StockInfo;
  thesis: Thesis;
  debate: Argument[];
  explanation: Explanation;
  citationReport: CitationReport;
  accepted: SourceDoc[];
  quarantined: Quarantine[];
  /** 0 to 1: daily-return volatility, annualised. Used by the risk manager. */
  volatility: number;
  source: "ai" | "rules";
  dataMode: "live" | "sample";
  generatedAt: string;
}

export interface Explanation {
  english: string;
  hindi?: string;
}

/** One live step shown to the user while the desk works. */
export interface DeskEvent {
  agent:
    | "Data"
    | "Guard"
    | "Researcher"
    | "Bull"
    | "Bear"
    | "Skeptic"
    | "Judge"
    | "Explainer"
    | "Auditor";
  status: "working" | "done" | "warning";
  message: string;
}
