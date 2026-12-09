import { z } from "zod";
import { UNIVERSE } from "./data/universe";

const SYMBOLS = UNIVERSE.map((stock) => stock.symbol) as [string, ...string[]];
const SECTORS = [
  "Energy",
  "IT",
  "Banking",
  "Financial Services",
  "FMCG",
  "Automobile",
  "Pharma",
  "Telecom",
  "Metals",
  "Infrastructure",
] as const;

/** Largest request body accepted, in bytes. */
export const MAX_BODY_BYTES = 16_384;
export const MAX_FEED_ITEMS = 5;

const feedItemSchema = z
  .object({
    title: z.string().trim().min(3).max(200),
    text: z.string().trim().max(2_000).default(""),
    publisher: z.string().trim().min(2).max(80),
    url: z.union([z.url({ protocol: /^https?$/ }), z.literal("")]).optional(),
  })
  .strict();

/** A request to research one stock, with optional live feed items. */
export const analyzeRequestSchema = z
  .object({
    symbol: z.enum(SYMBOLS),
    feed: z.array(feedItemSchema).max(MAX_FEED_ITEMS).default([]),
  })
  .strict();

/** A request to build the paper portfolio from forecasts already made. */
export const portfolioRequestSchema = z
  .object({
    candidates: z
      .array(
        z
          .object({
            symbol: z.enum(SYMBOLS),
            name: z.string().min(1).max(80),
            sector: z.enum(SECTORS),
            direction: z.enum(["outperform", "underperform"]),
            probability: z.number().min(0).max(1),
            volatility: z.number().min(0).max(5),
          })
          .strict(),
      )
      .min(1)
      .max(UNIVERSE.length),
  })
  .strict();

export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>;

/** The first validation message, short enough to show the user. */
export function firstIssue(error: z.ZodError): string {
  const issue = error.issues[0];
  return issue ? `${issue.path.join(".") || "request"}: ${issue.message}` : "Invalid request.";
}
