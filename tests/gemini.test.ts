import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const { list, generateContent } = vi.hoisted(() => ({ list: vi.fn(), generateContent: vi.fn() }));

vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { list, generateContent };
  },
  ThinkingLevel: { LOW: "LOW" },
  HarmCategory: {
    HARM_CATEGORY_HARASSMENT: "HARM_CATEGORY_HARASSMENT",
    HARM_CATEGORY_HATE_SPEECH: "HARM_CATEGORY_HATE_SPEECH",
    HARM_CATEGORY_SEXUALLY_EXPLICIT: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
    HARM_CATEGORY_DANGEROUS_CONTENT: "HARM_CATEGORY_DANGEROUS_CONTENT",
  },
  HarmBlockThreshold: { BLOCK_MEDIUM_AND_ABOVE: "BLOCK_MEDIUM_AND_ABOVE" },
}));

const { GeminiModel } = await import("@/lib/agents/llm");

const schema = z.object({ ok: z.boolean() });
const request = { system: "s", prompt: "p", schema, timeoutMs: 5_000 };
const models = (...names: string[]) => ({
  async *[Symbol.asyncIterator]() {
    for (const name of names) yield { name };
  },
});

afterEach(() => {
  list.mockReset();
  generateContent.mockReset();
});

describe("GeminiModel (mocked SDK)", () => {
  it("discovers models and returns parsed JSON", async () => {
    list.mockResolvedValue(models("models/gemini-3.1-flash-lite", "models/gemini-2.5-flash"));
    generateContent.mockResolvedValue({ text: '{"ok":true}' });
    const out = await new GeminiModel("key").generateJson(request);
    expect(out).toEqual({ ok: true });
    expect(generateContent.mock.calls[0]?.[0]?.model).toBe("gemini-3.1-flash-lite");
  });

  it("falls over to the next model on a retryable error", async () => {
    list.mockResolvedValue(models("models/gemini-3.1-flash-lite", "models/gemini-2.5-flash"));
    generateContent
      .mockRejectedValueOnce(new Error("503 overloaded"))
      .mockResolvedValueOnce({ text: '{"ok":true}' });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const out = await new GeminiModel("key").generateJson(request);
    warn.mockRestore();
    expect(out).toEqual({ ok: true });
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it("stops on a non-retryable error without trying more models", async () => {
    list.mockResolvedValue(models("models/gemini-3.1-flash", "models/gemini-2.5-flash"));
    generateContent.mockRejectedValue(new Error("invalid api key"));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(new GeminiModel("key").generateJson(request)).rejects.toThrow("invalid api key");
    warn.mockRestore();
    expect(generateContent).toHaveBeenCalledOnce();
  });

  it("recovers from a failed model discovery by using the default model", async () => {
    list.mockRejectedValue(new Error("network down"));
    generateContent.mockResolvedValue({ text: '```json\n{"ok":true}\n```' });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const out = await new GeminiModel("key", "gemini-flash-lite-latest").generateJson(request);
    warn.mockRestore();
    expect(out).toEqual({ ok: true });
    expect(generateContent.mock.calls[0]?.[0]?.model).toBe("gemini-flash-lite-latest");
  });

  it("asks a Gemini 3 model to think only a little, for speed", async () => {
    list.mockResolvedValue(models("models/gemini-3.1-flash"));
    generateContent.mockResolvedValue({ text: '{"ok":true}' });
    await new GeminiModel("key").generateJson(request);
    expect(generateContent.mock.calls[0]?.[0]?.config?.thinkingConfig).toEqual({
      thinkingLevel: "LOW",
    });
  });

  it("keeps a pinned model first but still learns the others as fallback", async () => {
    list.mockResolvedValue(models("models/gemini-3.1-flash-lite"));
    generateContent.mockResolvedValue({ text: '{"ok":true}' });
    await new GeminiModel("key", "gemini-2.5-flash").generateJson(request);
    expect(generateContent.mock.calls[0]?.[0]?.model).toBe("gemini-2.5-flash");
  });

  it("does not ask an older model to think, and tolerates an empty reply body", async () => {
    list.mockResolvedValue(models("models/gemini-2.5-flash"));
    generateContent.mockResolvedValue({ text: undefined });
    await expect(new GeminiModel("key").generateJson(request)).rejects.toBeInstanceOf(Error);
    expect(generateContent.mock.calls[0]?.[0]?.config?.thinkingConfig).toBeUndefined();
  });
});
