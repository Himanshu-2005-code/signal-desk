import { describe, expect, it } from "vitest";
import { AI_BUDGET_MS } from "@/lib/config";

/**
 * The analyze route runs as a serverless function. On the smallest supported
 * plan that function can be capped near 60s, so the AI time budget must stay
 * well under it: if Gemini is slow or returns 503 "high demand", the desk has
 * to abandon the AI and finish with its cited rule-based agents (and flush the
 * stream) before the function is killed — otherwise the client sees a network
 * error mid-analysis. This guards against the budget creeping back up.
 */
describe("AI time budget", () => {
  it("stays safely under the serverless function limit", () => {
    expect(AI_BUDGET_MS).toBeLessThanOrEqual(50_000);
  });
});
