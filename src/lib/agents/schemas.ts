import { z } from "zod";

const citationSchema = z.object({
  docId: z.string().regex(/^D\d{1,2}$/, "Cite a document id such as D1."),
  quote: z.string().min(1).max(300),
});

const claimSchema = z.object({
  text: z.string().min(1).max(260),
  citations: z.array(citationSchema).min(1).max(3),
});

/** Researcher: the facts that matter, each with its source passage. */
export const researchSchema = z.object({
  findings: z.array(claimSchema).min(2).max(10),
});

/** One debater's case. */
export const argumentSchema = z.object({
  summary: z.string().min(1).max(400),
  claims: z.array(claimSchema).min(1).max(5),
});

/** Judge: the thesis and a forecast someone can check later. */
export const judgeSchema = z.object({
  direction: z.enum(["outperform", "underperform"]),
  probability: z.number().min(0).max(1),
  summary: z.string().min(1).max(500),
  claims: z.array(claimSchema).min(1).max(6),
  risks: z.array(z.string().min(1).max(200)).min(1).max(4),
});

/** Explainer: plain language for a first-time investor, in English and Hindi. */
export const explainSchema = z.object({
  english: z.string().min(1).max(1200),
  hindi: z.string().min(1).max(1500),
});

export type ResearchOutput = z.infer<typeof researchSchema>;
export type ArgumentOutput = z.infer<typeof argumentSchema>;
export type JudgeOutput = z.infer<typeof judgeSchema>;
export type ExplainOutput = z.infer<typeof explainSchema>;
