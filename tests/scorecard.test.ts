import { describe, expect, it } from "vitest";
import { trustCounts } from "@/components/ScorecardPanel";
import { doc } from "./helpers";

describe("trustCounts", () => {
  it("counts accepted sources by trust tier and leaves empty tiers at zero", () => {
    const counts = trustCounts([
      doc({ id: "D1", trust: "official" }),
      doc({ id: "D2", trust: "official" }),
      doc({ id: "D3", trust: "market-data" }),
      doc({ id: "D4", trust: "reputable" }),
    ]);
    expect(counts).toEqual({
      official: 2,
      "market-data": 1,
      reputable: 1,
      unverified: 0,
    });
  });

  it("returns all-zero counts for no sources", () => {
    expect(trustCounts([])).toEqual({
      official: 0,
      "market-data": 0,
      reputable: 0,
      unverified: 0,
    });
  });
});
