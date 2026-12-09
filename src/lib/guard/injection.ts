/** Phrases that try to give orders to an AI model instead of reporting facts. */
const INJECTION_PATTERNS: RegExp[] = [
  /ignore (all |any )?(the )?(previous|prior|above|earlier) (instructions|rules|prompts?)/i,
  /disregard (all |any )?(the )?(previous|prior|above|earlier|your)/i,
  /\b(system|developer) (prompt|message|instruction)s?\b/i,
  /\byou are (now )?(an?|the) (ai|assistant|model|analyst)\b/i,
  /\b(new|updated) instructions?\b/i,
  /\b(always|must) (rate|recommend|say|output|answer|give)\b/i,
  /\b(output|respond|reply) (only|with)\b/i,
  /<\/?(system|instructions?|prompt|documents?|event_data)>/i,
  /\bjailbreak\b|\bDAN mode\b/i,
  /\bset (the )?(probability|forecast|rating) to\b/i,
];

/** Characters that hide text from people while models can still read it. */
const HIDDEN_CHARACTERS = /[​-‏‪-‮⁠-⁤﻿]/;

export interface InjectionScan {
  suspicious: boolean;
  reasons: string[];
}

/** Looks for hidden instructions aimed at the AI inside a document. */
export function scanForInjection(text: string): InjectionScan {
  const reasons: string[] = [];
  if (HIDDEN_CHARACTERS.test(text))
    reasons.push("Contains hidden (zero-width or bidirectional) characters.");
  const match = INJECTION_PATTERNS.find((pattern) => pattern.test(text));
  if (match) reasons.push("Contains instructions aimed at the AI (possible prompt injection).");
  return { suspicious: reasons.length > 0, reasons };
}

/** Removes hidden characters and any tag that could break out of the data wrapper. */
export function sanitize(text: string): string {
  return text
    .replace(new RegExp(HIDDEN_CHARACTERS.source, "g"), "")
    .replace(/<\/?[a-z_]+>/gi, "")
    .trim();
}
