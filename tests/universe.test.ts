import { describe, expect, it } from "vitest";
import { findStock, UNIVERSE } from "@/lib/data/universe";

const SECTORS = new Set([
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
]);

describe("stock universe", () => {
  it("offers a broad, unique set of NSE stocks", () => {
    expect(UNIVERSE.length).toBeGreaterThanOrEqual(30);
    const symbols = UNIVERSE.map((stock) => stock.symbol);
    expect(new Set(symbols).size).toBe(symbols.length);
  });

  it("gives every stock an NSE symbol and a known sector", () => {
    for (const stock of UNIVERSE) {
      expect(stock.symbol.endsWith(".NS")).toBe(true);
      expect(stock.name.length).toBeGreaterThan(0);
      expect(SECTORS.has(stock.sector)).toBe(true);
    }
  });

  it("finds a stock by symbol and returns undefined for an unknown one", () => {
    expect(findStock("RELIANCE.NS")?.name).toBe("Reliance Industries");
    expect(findStock("NOPE.NS")).toBeUndefined();
  });
});
