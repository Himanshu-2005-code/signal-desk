import { describe, expect, it, vi } from "vitest";
import { ResearchDesk } from "@/lib/agents/desk";
import type { JsonRequest, LanguageModel } from "@/lib/agents/llm";
import { sentences } from "@/lib/agents/rules";
import { SHOCK_PRESETS } from "@/lib/client/presets";
import type { DeskEvent, SourceDoc } from "@/lib/types";
import { reliance, samplePack } from "./helpers";

/** A fake Gemini that answers by role, citing one real quote and one invented quote. */
function fakeModel(
  priceDoc: SourceDoc,
  overrides: { judgeProbability?: number; fail?: boolean } = {},
): LanguageModel & { calls: string[] } {
  const real = { docId: priceDoc.id, quote: sentences(priceDoc)[1] ?? "" };
  const fake = { docId: priceDoc.id, quote: "the stock returned +90% in one day" };
  const calls: string[] = [];
  return {
    calls,
    async generateJson<T>(request: JsonRequest<T>): Promise<T> {
      const role = /You are (?:the )?(\w+)/.exec(request.system)?.[1] ?? "Explainer";
      calls.push(role);
      if (overrides.fail) throw new Error("503 high demand");
      const answers: Record<string, unknown> = {
        Researcher: {
          findings: [
            { text: "Momentum", citations: [real] },
            { text: "Invented", citations: [fake] },
          ],
        },
        Judge: {
          direction: "outperform",
          probability: overrides.judgeProbability ?? 0.95,
          summary: "Guaranteed returns ahead.",
          claims: [{ text: "Momentum", citations: [real] }],
          risks: ["Reversal"],
        },
        Explainer: { english: "Simple words. Not advice.", hindi: "सरल शब्द।" },
      };
      const debater = { summary: `${role} view`, claims: [{ text: "Point", citations: [real] }] };
      return request.schema.parse(answers[role] ?? debater);
    },
  };
}

async function setup(feed = [] as (typeof SHOCK_PRESETS)[number]["item"][]) {
  const pack = await samplePack(reliance, feed);
  const priceDoc = pack.docs.find((doc) => doc.kind === "price") as SourceDoc;
  return { pack, priceDoc };
}

describe("research desk", () => {
  it("runs every agent, drops invented citations and calibrates the forecast", async () => {
    const { pack, priceDoc } = await setup();
    const model = fakeModel(priceDoc);
    const analysis = await new ResearchDesk(model).analyse(reliance, pack);
    expect(model.calls.sort()).toEqual(
      ["Bear", "Bull", "Explainer", "Judge", "Researcher", "Skeptic"].sort(),
    );
    expect(analysis.source).toBe("ai");
    expect(analysis.citationReport.dropped.map((item) => item.claim)).toContain("Invented");
    expect(analysis.thesis.forecast.probability).toBe(0.8);
    expect(analysis.thesis.summary).toBe("possible returns ahead.");
    expect(analysis.debate.map((side) => side.stance)).toEqual(["bull", "bear", "skeptic"]);
  });

  it("flips a forecast whose probability is below one half", async () => {
    const { pack, priceDoc } = await setup();
    const analysis = await new ResearchDesk(fakeModel(priceDoc, { judgeProbability: 0.3 })).analyse(
      reliance,
      pack,
    );
    expect(analysis.thesis.forecast).toMatchObject({ direction: "underperform", probability: 0.7 });
  });

  it("keeps poisoned and fake items away from the agents during a Market Shock", async () => {
    const { pack, priceDoc } = await setup(SHOCK_PRESETS.map((preset) => preset.item));
    const analysis = await new ResearchDesk(fakeModel(priceDoc)).analyse(reliance, pack);
    expect(analysis.quarantined.map((item) => item.doc.publisher)).toEqual([
      "MarketBuzz Telegram",
      "Unknown blog",
    ]);
    expect(analysis.accepted.some((doc) => doc.publisher === "Reserve Bank of India")).toBe(true);
  });

  it("finishes with cited rules when the AI fails, and says so", async () => {
    const { pack, priceDoc } = await setup();
    const events: DeskEvent[] = [];
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const analysis = await new ResearchDesk(fakeModel(priceDoc, { fail: true }), (event) =>
      events.push(event),
    ).analyse(reliance, pack);
    warn.mockRestore();
    expect(analysis.source).toBe("rules");
    expect(analysis.citationReport.accuracy).toBe(1);
    expect(analysis.thesis.claims.length).toBeGreaterThan(0);
    expect(events.some((event) => /cited rules took over/.test(event.message))).toBe(true);
  });

  it("works with no API key at all", async () => {
    const { pack } = await setup();
    const analysis = await new ResearchDesk(null).analyse(reliance, pack);
    expect(analysis).toMatchObject({ source: "rules", dataMode: "sample" });
    expect(analysis.explanation.hindi).toBeTruthy();
  });

  it("makes no model calls after the browser has left", async () => {
    const { pack, priceDoc } = await setup();
    const model = fakeModel(priceDoc);
    const gone = new AbortController();
    gone.abort();
    await new ResearchDesk(model, () => {}, gone.signal).analyse(reliance, pack);
    expect(model.calls).toHaveLength(0);
  });
});
