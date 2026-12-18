"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useAnalysis } from "@/hooks/useAnalysis";
import { useHistory } from "@/lib/client/history";
import type { FeedItem } from "@/lib/data/market";
import { UNIVERSE } from "@/lib/data/universe";
import { AgentTimeline } from "./AgentTimeline";
import { DebatePanel } from "./DebatePanel";
import { ExplainPanel } from "./ExplainPanel";
import { FeedEditor } from "./FeedEditor";
import styles from "./Panels.module.css";
import { ScorecardPanel } from "./ScorecardPanel";
import { SourcesPanel } from "./SourcesPanel";
import { StockPicker } from "./StockPicker";
import { ThesisCard } from "./ThesisCard";

/** The whole research desk: pick, (optionally) add feed items, run, read, build a portfolio. */
export function Desk() {
  const [symbol, setSymbol] = useState(UNIVERSE[0]?.symbol ?? "");
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const { history, save } = useHistory();
  const { events, analysis, error, busy, run, cancel } = useAnalysis();
  const resultHeading = useRef<HTMLDivElement>(null);
  const docs = useMemo(
    () => new Map((analysis?.accepted ?? []).map((doc) => [doc.id, doc])),
    [analysis],
  );

  useEffect(() => {
    if (analysis) resultHeading.current?.querySelector<HTMLElement>("h2")?.focus();
  }, [analysis]);

  const analyzed = Object.keys(history).length;

  const analyze = async () => {
    const result = await run(symbol, feed);
    if (result) save(result);
  };

  return (
    <div className={styles.layout}>
      <div className={styles.controls}>
        <StockPicker
          symbol={symbol}
          busy={busy}
          onSymbol={setSymbol}
          onAnalyze={analyze}
          onCancel={cancel}
        />
        <FeedEditor items={feed} busy={busy} onChange={setFeed} />
        {analyzed > 0 && (
          <p className={styles.deskNote}>
            {analyzed} stock{analyzed === 1 ? "" : "s"} analysed this session. Build a risk-managed
            book in <a href="/portfolio">Paper portfolio</a>.
          </p>
        )}
      </div>
      <div className={styles.results} aria-busy={busy}>
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
        <AgentTimeline events={events} busy={busy} />
        {analysis && (
          <div ref={resultHeading}>
            <ThesisCard analysis={analysis} docs={docs} />
            <ScorecardPanel analysis={analysis} />
            <ExplainPanel explanation={analysis.explanation} />
            <DebatePanel debate={analysis.debate} docs={docs} />
            <SourcesPanel accepted={analysis.accepted} quarantined={analysis.quarantined} />
          </div>
        )}
        {!analysis && !busy && events.length === 0 && (
          <p className={styles.hint}>
            Pick a stock and run the desk. Results, citations and the debate appear here.
          </p>
        )}
      </div>
    </div>
  );
}
