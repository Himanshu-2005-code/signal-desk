// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentTimeline } from "@/components/AgentTimeline";
import { DebatePanel } from "@/components/DebatePanel";
import { ExplainPanel } from "@/components/ExplainPanel";
import { FeedEditor } from "@/components/FeedEditor";
import { PortfolioPanel } from "@/components/PortfolioPanel";
import { ScorecardPanel } from "@/components/ScorecardPanel";
import { SourcesPanel } from "@/components/SourcesPanel";
import { StockPicker } from "@/components/StockPicker";
import { ThesisCard } from "@/components/ThesisCard";
import { ResearchDesk } from "@/lib/agents/desk";
import { SHOCK_PRESETS } from "@/lib/client/presets";
import { reliance, samplePack } from "./helpers";

afterEach(cleanup);

/** WCAG 2.1 A and AA rules from axe-core; colour contrast needs a real browser, so it is left out. */
async function violations(container: HTMLElement): Promise<string[]> {
  const result = await axe.run(container, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    rules: { "color-contrast": { enabled: false } },
  });
  return result.violations.map((violation) => violation.id);
}

async function analysis() {
  const pack = await samplePack(
    reliance,
    SHOCK_PRESETS.map((preset) => preset.item),
  );
  return new ResearchDesk(null).analyse(reliance, pack);
}

describe("accessibility (axe-core)", () => {
  it("stock picker and feed editor have labels and no violations", async () => {
    const { container } = render(
      <>
        <StockPicker
          symbol="TCS.NS"
          busy={false}
          onSymbol={() => {}}
          onAnalyze={() => {}}
          onCancel={() => {}}
        />
        <FeedEditor items={[]} busy={false} onChange={() => {}} />
      </>,
    );
    expect(await violations(container)).toEqual([]);
    expect(screen.getByLabelText("NSE stock")).toBeTruthy();
    expect(screen.getByLabelText("Headline")).toBeTruthy();
  });

  it("a Market Shock button adds an item to the feed", () => {
    const onChange = vi.fn();
    render(<FeedEditor items={[]} busy={false} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: /RBI rate hike/ }));
    expect(onChange).toHaveBeenCalledWith([SHOCK_PRESETS[0]?.item]);
  });

  it("timeline announces progress politely", async () => {
    const { container } = render(
      <AgentTimeline
        events={[{ agent: "Guard", status: "warning", message: "Quarantined 2" }]}
        busy
      />,
    );
    expect(await violations(container)).toEqual([]);
    expect(container.querySelector('[aria-live="polite"]')).not.toBeNull();
  });

  it("results, debate, sources and explanation have no violations", async () => {
    const result = await analysis();
    const docs = new Map(result.accepted.map((doc) => [doc.id, doc]));
    const { container } = render(
      <>
        <ThesisCard analysis={result} docs={docs} />
        <ScorecardPanel analysis={result} />
        <ExplainPanel explanation={result.explanation} />
        <DebatePanel debate={result.debate} docs={docs} />
        <SourcesPanel accepted={result.accepted} quarantined={result.quarantined} />
        <PortfolioPanel analyses={[result]} />
      </>,
    );
    expect(await violations(container)).toEqual([]);
    expect(screen.getByText(/Quarantined \(2\)/)).toBeTruthy();
    expect(screen.getByText("Trust & safety scorecard")).toBeTruthy();
  });

  it("switches the explanation to Hindi", async () => {
    const result = await analysis();
    render(<ExplainPanel explanation={result.explanation} />);
    fireEvent.click(screen.getByRole("button", { name: "हिन्दी" }));
    expect(screen.getByText(/सलाह नहीं/).getAttribute("lang")).toBe("hi");
  });
});

describe("stock picker controls", () => {
  it("shows a Stop button while busy and cancels when clicked", () => {
    const onCancel = vi.fn();
    const { rerender } = render(
      <StockPicker
        symbol="TCS.NS"
        busy
        onSymbol={() => {}}
        onAnalyze={() => {}}
        onCancel={onCancel}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Stop" }));
    expect(onCancel).toHaveBeenCalledOnce();
    rerender(
      <StockPicker
        symbol="TCS.NS"
        busy={false}
        onSymbol={() => {}}
        onAnalyze={() => {}}
        onCancel={onCancel}
      />,
    );
    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
  });
});
