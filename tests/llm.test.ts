import { describe, expect, it } from "vitest";
import { z } from "zod";
import { createModel, parseJson, rankModels, toGeminiSchema, withTimeout } from "@/lib/agents/llm";

describe("Gemini helpers", () => {
  it("prefers stable Flash-Lite, newest first, and skips non-text models", () => {
    expect(
      rankModels([
        "models/gemini-2.5-flash",
        "models/gemini-3.1-flash-lite",
        "models/gemini-3.5-flash-preview",
        "models/gemini-3.1-flash-image",
        "models/gemini-3.1-flash",
      ]),
    ).toEqual([
      "gemini-3.1-flash-lite",
      "gemini-3.1-flash",
      "gemini-2.5-flash",
      "gemini-3.5-flash-preview",
    ]);
  });

  it("reads JSON with or without code fences", () => {
    expect(parseJson('```json\n{"value":1}\n```')).toEqual({ value: 1 });
    expect(() => parseJson("not json")).toThrow();
  });

  it("sends Gemini only the schema keywords it supports", () => {
    const schema = toGeminiSchema(
      z.object({ name: z.string().max(5), items: z.array(z.number()).min(1) }).strict(),
    );
    expect(JSON.stringify(schema)).not.toMatch(/\$schema|additionalProperties|maxLength/);
    expect(schema).toMatchObject({ type: "object", required: ["name", "items"] });
  });

  it("times out a call that never returns", async () => {
    await expect(withTimeout(new Promise(() => {}), 10, "call")).rejects.toThrow("call timed out");
  });

  it("only creates a model when a key is set", () => {
    expect(createModel({})).toBeNull();
    expect(createModel({ GEMINI_API_KEY: "  " })).toBeNull();
    expect(createModel({ GEMINI_API_KEY: "test-key" })).not.toBeNull();
  });
});
