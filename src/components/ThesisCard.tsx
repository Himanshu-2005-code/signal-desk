import type { Analysis, SourceDoc } from "@/lib/types";
import { CitedClaim } from "./CitedClaim";
import styles from "./Panels.module.css";

/** The Judge's forecast, its cited reasons, risks and the citation audit. */
export function ThesisCard({
  analysis,
  docs,
}: {
  analysis: Analysis;
  docs: Map<string, SourceDoc>;
}) {
  const { thesis, citationReport } = analysis;
  const percent = Math.round(thesis.forecast.probability * 100);
  return (
    <section className={styles.panel} aria-labelledby="thesis-title">
      <h2 id="thesis-title" tabIndex={-1}>
        {analysis.stock.name}: forecast
      </h2>
      <p className={styles.dataTag}>
        <span
          className={`${styles.badge} ${analysis.dataMode === "live" ? styles.official : styles.unverified}`}
        >
          {analysis.dataMode === "live" ? "Live data" : "Sample data"}
        </span>{" "}
        {analysis.dataMode === "live"
          ? "Live NSE data from Yahoo Finance"
          : "Live data unavailable — labelled sample data"}
      </p>
      <p className={styles.forecast}>
        <span className={styles.bigNumber}>{percent}%</span> {thesis.forecast.statement}
      </p>
      <meter min={0} max={100} value={percent} aria-label={`Probability ${percent}%`} />
      <p>{thesis.summary}</p>
      <h3>Why (every reason is cited)</h3>
      <ul className={styles.claims}>
        {thesis.claims.map((claim, index) => (
          <CitedClaim key={index} claim={claim} docs={docs} />
        ))}
      </ul>
      <h3>Main risks</h3>
      <ul>
        {thesis.risks.map((risk) => (
          <li key={risk}>{risk}</li>
        ))}
      </ul>
      <p className={styles.audit}>
        Citation audit: {citationReport.verified} of {citationReport.checked} citations matched
        their source word for word ({Math.round(citationReport.accuracy * 100)}%).{" "}
        {citationReport.dropped.length} unsupported claim(s) were removed.
        {" · "}Made by {analysis.source === "ai" ? "Gemini agents" : "cited rules (AI unavailable)"}{" "}
        on {analysis.dataMode === "live" ? "live Yahoo Finance data" : "labelled sample data"}.
      </p>
    </section>
  );
}
