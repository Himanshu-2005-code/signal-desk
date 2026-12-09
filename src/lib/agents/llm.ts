/**
 * The language-model client: a thin, testable wrapper over Google Gemini with JSON mode,
 * automatic model discovery and failover between models.
 */
import { GoogleGenAI, HarmBlockThreshold, HarmCategory, ThinkingLevel } from "@google/genai";
import { z } from "zod";

export interface JsonRequest<T> {
  system: string;
  prompt: string;
  schema: z.ZodType<T>;
  timeoutMs: number;
  signal?: AbortSignal;
}

/** Anything that can answer a prompt with JSON matching a schema. Tests use a fake. */
export interface LanguageModel {
  generateJson<T>(request: JsonRequest<T>): Promise<T>;
}

const FALLBACK_MODEL = "gemini-flash-lite-latest";
const MAX_MODELS_TRIED = 3;
const DISCOVERY_TIMEOUT_MS = 5_000;

/** Block medium-and-above harmful content on every call, as a responsible default. */
const SAFETY_SETTINGS = [
  HarmCategory.HARM_CATEGORY_HARASSMENT,
  HarmCategory.HARM_CATEGORY_HATE_SPEECH,
  HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
  HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
].map((category) => ({ category, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE }));
/** Errors where trying another model can help: busy, over quota, missing model, bad JSON, timeout. */
const RETRYABLE =
  /(404|429|500|503|not found|quota|unavailable|overloaded|high demand|abort|timeout|json)/i;

/**
 * Races a promise against a timeout.
 *
 * @param promise - The work to bound.
 * @param ms - How long to wait before giving up.
 * @param label - A name used in the timeout error message.
 * @returns The promise's value, or rejects if it takes longer than `ms`.
 */
export function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms} ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * Orders Flash models for use: stable before preview, Flash-Lite first (faster, higher free
 * quota), newest version first. Skips image, audio and other non-text models.
 *
 * @param names - Raw model names from the Gemini API (e.g. "models/gemini-3.1-flash").
 * @returns Bare model names, best first.
 */
export function rankModels(names: string[]): string[] {
  const version = (name: string) => Number(/gemini-(\d+(?:\.\d+)?)/.exec(name)?.[1] ?? 0);
  const score = (name: string) =>
    (name.includes("preview") ? 0 : 20) + (name.includes("lite") ? 10 : 0) + version(name);
  return names
    .map((name) => name.replace(/^models\//, ""))
    .filter(
      (name) => /flash/.test(name) && !/(image|audio|tts|live|embed|vision|thinking)/.test(name),
    )
    .sort((first, second) => score(second) - score(first));
}

const GEMINI_SCHEMA_KEYS = new Set([
  "type",
  "properties",
  "required",
  "items",
  "enum",
  "description",
  "minItems",
  "maxItems",
  "minimum",
  "maximum",
  "anyOf",
  "format",
]);

/** Converts a zod schema to the JSON Schema subset that Gemini accepts. */
export function toGeminiSchema(schema: z.ZodType): unknown {
  const strip = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(strip);
    if (node === null || typeof node !== "object") return node;
    const entries = Object.entries(node).filter(([key]) => GEMINI_SCHEMA_KEYS.has(key));
    return Object.fromEntries(
      entries.map(([key, value]) =>
        key === "properties"
          ? [
              key,
              Object.fromEntries(
                Object.entries(value as object).map(([name, sub]) => [name, strip(sub)]),
              ),
            ]
          : [key, strip(value)],
      ),
    );
  };
  return strip(z.toJSONSchema(schema));
}

/** Cleans a model reply into a JSON value (some replies wrap JSON in ``` fences). */
export function parseJson(text: string): unknown {
  return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, "").trim());
}

/** Google Gemini with JSON mode, model discovery and failover between models. */
export class GeminiModel implements LanguageModel {
  private readonly ai: GoogleGenAI;
  private models: string[];
  private discovery: Promise<void> | null = null;
  /** True when GEMINI_MODEL pinned a model, so discovery keeps it first. */
  private readonly pinned: boolean;

  constructor(apiKey: string, pinnedModel?: string) {
    this.ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: "v1beta" } });
    this.pinned = Boolean(pinnedModel);
    this.models = [pinnedModel ?? FALLBACK_MODEL];
  }

  private discover(): Promise<void> {
    const lookup = async () => {
      const names: string[] = [];
      for await (const model of await this.ai.models.list()) if (model.name) names.push(model.name);
      const ranked = rankModels(names);
      if (ranked.length > 0) {
        // A pinned model stays first; otherwise trust the discovered ranking.
        const preferred = this.pinned ? this.models.slice(0, 1) : [];
        this.models = [...new Set([...preferred, ...ranked])];
      }
    };
    this.discovery ??= withTimeout(lookup(), DISCOVERY_TIMEOUT_MS, "Model discovery").catch(
      (error: unknown) => {
        console.warn("Model discovery failed:", String(error).slice(0, 160));
        this.discovery = null;
      },
    );
    return this.discovery;
  }

  async generateJson<T>(request: JsonRequest<T>): Promise<T> {
    await this.discover();
    const deadline = Date.now() + request.timeoutMs;
    let lastError: unknown = new Error("No Gemini model available.");
    for (const model of this.models.slice(0, MAX_MODELS_TRIED)) {
      const remaining = deadline - Date.now();
      if (remaining < 1_000 || request.signal?.aborted) break;
      try {
        return await withTimeout(this.ask(model, request), remaining, `Model ${model}`);
      } catch (error) {
        lastError = error;
        console.warn(`Gemini model ${model} failed:`, String(error).slice(0, 160));
        if (!RETRYABLE.test(String(error))) break;
      }
    }
    throw lastError;
  }

  private async ask<T>(model: string, request: JsonRequest<T>): Promise<T> {
    const response = await this.ai.models.generateContent({
      model,
      contents: request.prompt,
      config: {
        systemInstruction: request.system,
        responseMimeType: "application/json",
        responseJsonSchema: toGeminiSchema(request.schema),
        temperature: 0.3,
        abortSignal: request.signal,
        safetySettings: SAFETY_SETTINGS,
        // Gemini 3 models think before answering; a low level keeps each agent fast.
        ...(/gemini-3/.test(model) ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
      },
    });
    return request.schema.parse(parseJson(response.text ?? ""));
  }
}

/** The configured model, or null when no API key is set (the desk then uses its rules only). */
export function createModel(env: Record<string, string | undefined>): LanguageModel | null {
  const key = env.GEMINI_API_KEY?.trim();
  return key ? new GeminiModel(key, env.GEMINI_MODEL?.trim() || undefined) : null;
}
