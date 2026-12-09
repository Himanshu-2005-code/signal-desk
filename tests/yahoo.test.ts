import { describe, expect, it, vi } from "vitest";

const { chart, search, quoteSummary } = vi.hoisted(() => ({
  chart: vi.fn(),
  search: vi.fn(),
  quoteSummary: vi.fn(),
}));

vi.mock("yahoo-finance2", () => ({
  default: class {
    chart = chart;
    search = search;
    quoteSummary = quoteSummary;
  },
}));

const { YahooProvider } = await import("@/lib/data/yahoo");

describe("YahooProvider (mocked SDK)", () => {
  const provider = new YahooProvider();

  it("keeps only price points that have a close", async () => {
    chart.mockResolvedValue({
      quotes: [
        { date: new Date("2026-12-01T00:00:00Z"), close: 100 },
        { date: new Date("2026-12-02T00:00:00Z"), close: null },
        { date: new Date("2026-12-03T00:00:00Z"), close: 102 },
      ],
    });
    expect(await provider.prices("TCS.NS")).toEqual([
      { date: "2026-12-01", close: 100 },
      { date: "2026-12-03", close: 102 },
    ]);
  });

  it("maps news into source items", async () => {
    search.mockResolvedValue({
      news: [
        {
          title: "Result beat",
          publisher: "Reuters",
          link: "https://reuters.com/x",
          providerPublishTime: new Date("2026-12-01T09:00:00Z"),
        },
      ],
    });
    expect(await provider.news("TCS")).toEqual([
      {
        title: "Result beat",
        publisher: "Reuters",
        url: "https://reuters.com/x",
        publishedAt: "2026-12-01T09:00:00.000Z",
      },
    ]);
  });

  it("reads the fundamentals it needs", async () => {
    quoteSummary.mockResolvedValue({
      summaryDetail: { trailingPE: 28 },
      financialData: { revenueGrowth: 0.09, profitMargins: 0.2, debtToEquity: 15 },
      assetProfile: { longBusinessSummary: "A software company." },
    });
    expect(await provider.fundamentals("TCS.NS")).toEqual({
      trailingPE: 28,
      revenueGrowth: 0.09,
      profitMargins: 0.2,
      debtToEquity: 15,
      businessSummary: "A software company.",
    });
  });
});
