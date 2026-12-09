import type { Analysis, TrustLevel } from "@/lib/types";
import styles from "./Panels.module.css";

const TIERS: TrustLevel[] = ["official", "market-data", "reputable", "unverified"];

/** Count accepted sources by trust tier (strongest first). */
export function trustCounts(accepted: Analysis["accepted"]): Record<TrustLevel, number> {
  const counts: Record<TrustLevel, number> = {
    official: 0,
    "market-data": 0,
    reputable: 0,
    unverified: 0,
  };
  for (const doc of accepted) counts[doc.trust] += 1;
  return counts;
}

/**
 * A one-glance "why you can trust this" panel. It surfaces the work the pipeline
 * already did: how many sources were vetted and how far each is trusted, how many
 * unsupported claims the citation audit removed, and how many suspicious items the
 * guard blocked before any agent could read them.
 */
export function ScorecardPanel({ analysis }: { analysis: Analysis }) {
  const { accepted, quarantined, citationReport } = analysis;
  const counts = trustCounts(accepted);
  const accuracy = Math.round(citationReport.accuracy * 100);
  const stats: { label: string; value: string | number }[] = [
    { label: "Sources vetted", value: accepted.length },
    { label: "Citation accuracy", value: `${accuracy}%` },
    { label: "Unsupported claims removed", value: citationReport.dropped.length },
    { label: "Manipulation items blocked", value: quarantined.length },
  ];
  return (
    <section className={styles.panel} aria-labelledby="scorecard-title">
      <h2 id="scorecard-title">Trust &amp; safety scorecard</h2>
      <p className={styles.dataTag}>
        Every claim is cited to a source; anything unsupported or suspicious is removed before you
        see it.
      </p>
      <dl className={styles.scorecard}>
        {stats.map((stat) => (
          <div key={stat.label} className={styles.stat}>
            <dt className={styles.statLabel}>{stat.label}</dt>
            <dd className={styles.statNum}>{stat.value}</dd>
          </div>
        ))}
      </dl>
      <div className={styles.tiers} aria-label="Accepted sources by trust level">
        {TIERS.map((tier) => (
          <span key={tier} className={`${styles.badge} ${styles[tier.replace("-", "")]}`}>
            {tier} {counts[tier]}
          </span>
        ))}
      </div>
    </section>
  );
}
