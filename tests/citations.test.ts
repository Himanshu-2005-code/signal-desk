import { describe, expect, it } from "vitest";
import { mergeReports, normalise, verifyClaims } from "@/lib/citations";
import { applyGuardrails, calibrate } from "@/lib/guardrails";
import { doc } from "./helpers";

const source = doc({ text: "Revenue rose 8% year on year, while margins held at 12%." });

describe("citation checker", () => {
  it("keeps a claim whose quote is really in the source", () => {
    const claims = [
      {
        text: "Revenue grew.",
        citations: [{ docId: "D1", quote: "revenue rose 8%  year on year" }],
      },
    ];
    const { claims: kept, report } = verifyClaims(claims, [source]);
    expect(kept).toHaveLength(1);
    expect(report.accuracy).toBe(1);
  });

  it("drops invented quotes, unknown sources, tiny quotes and uncited claims", () => {
    const claims = [
      { text: "Made up.", citations: [{ docId: "D1", quote: "revenue rose 40% year on year" }] },
      { text: "Unknown doc.", citations: [{ docId: "D9", quote: "revenue rose 8% year on year" }] },
      { text: "Too short.", citations: [{ docId: "D1", quote: "8%" }] },
      { text: "No source.", citations: [] },
    ];
    const { claims: kept, report } = verifyClaims(claims, [source]);
    expect(kept).toHaveLength(0);
    expect(report.dropped.map((item) => item.reason)).toEqual([
      "Quote not found in D1.",
      "Cites D9, which is not an accepted source.",
      "Quote from D1 is too short to check.",
      "No source cited.",
    ]);
    expect(report.accuracy).toBe(0);
  });

  it("normalises quote marks, dashes, spacing and case", () => {
    expect(normalise("“It’s  up” – 5%")).toBe('"it\'s up" - 5%');
  });

  it("adds reports together", () => {
    const merged = mergeReports([
      { checked: 2, verified: 2, accuracy: 1, dropped: [] },
      { checked: 2, verified: 1, accuracy: 0.5, dropped: [{ claim: "x", reason: "y" }] },
    ]);
    expect(merged).toMatchObject({ checked: 4, verified: 3, accuracy: 0.75 });
  });
});

describe("guardrails", () => {
  it("removes promises of returns but keeps warnings", () => {
    expect(applyGuardrails("Guaranteed returns of 20%")).toBe("possible returns of 20%");
    expect(applyGuardrails("There are no guaranteed returns.")).toBe(
      "There are no guaranteed returns.",
    );
    expect(applyGuardrails("This is a sure-shot pick, buy now")).toBe(
      "This is a speculative pick, watch",
    );
  });

  it("keeps probabilities inside the calibrated band", () => {
    expect(calibrate(0.99)).toBe(0.8);
    expect(calibrate(0.05)).toBe(0.2);
    expect(calibrate(Number.NaN)).toBe(0.5);
  });
});
