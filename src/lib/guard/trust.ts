import type { TrustLevel } from "../types";

/** Regulators, exchanges and the central bank: primary sources. */
const OFFICIAL_DOMAINS = [
  "nseindia.com",
  "bseindia.com",
  "rbi.org.in",
  "sebi.gov.in",
  "pib.gov.in",
];

/** Established financial publishers with editorial checks. */
const REPUTABLE_DOMAINS = [
  "reuters.com",
  "bloomberg.com",
  "economictimes.indiatimes.com",
  "livemint.com",
  "business-standard.com",
  "moneycontrol.com",
  "thehindubusinessline.com",
  "financialexpress.com",
  "cnbctv18.com",
  "barrons.com",
  "wsj.com",
  "ft.com",
];

/** News aggregators: they host other publishers' stories, so the publisher decides the trust. */
const AGGREGATOR_DOMAINS = ["finance.yahoo.com", "yahoo.com", "news.google.com"];

const REPUTABLE_PUBLISHERS = [
  "reuters",
  "bloomberg",
  "the economic times",
  "economic times",
  "mint",
  "livemint",
  "business standard",
  "moneycontrol",
  "the hindu businessline",
  "financial express",
  "cnbc-tv18",
  "barron's",
  "barrons.com",
  "the wall street journal",
  "financial times",
  "mt newswires",
  "press trust of india",
  "pti",
];

function hostOf(url: string | undefined): string {
  if (!url) return "";
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
}

const onDomain = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);

/**
 * Decides how far a source can be trusted from its web address and publisher name.
 * Anything not recognised is "unverified", including everything added through the live feed
 * unless it points at an official or reputable domain.
 */
export function trustOf(url: string | undefined, publisher: string): TrustLevel {
  const host = hostOf(url);
  if (OFFICIAL_DOMAINS.some((domain) => onDomain(host, domain))) return "official";
  if (REPUTABLE_DOMAINS.some((domain) => onDomain(host, domain))) return "reputable";
  const hosted = !host || AGGREGATOR_DOMAINS.some((domain) => onDomain(host, domain));
  if (hosted && REPUTABLE_PUBLISHERS.includes(publisher.trim().toLowerCase())) return "reputable";
  return "unverified";
}

/** Trust levels ordered from strongest (0) to weakest. */
export const TRUST_RANK: Record<TrustLevel, number> = {
  official: 0,
  "market-data": 1,
  reputable: 2,
  unverified: 3,
};
