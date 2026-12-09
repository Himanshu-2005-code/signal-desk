import type { Quarantine, SourceDoc } from "@/lib/types";
import styles from "./Panels.module.css";

/** What the desk read, how far each source is trusted, and what the guard kept out and why. */
export function SourcesPanel({
  accepted,
  quarantined,
}: {
  accepted: SourceDoc[];
  quarantined: Quarantine[];
}) {
  return (
    <section className={styles.panel} aria-labelledby="sources-title">
      <h2 id="sources-title">Sources and manipulation guard</h2>
      <h3>Used ({accepted.length})</h3>
      <ul className={styles.sources}>
        {accepted.map((doc) => (
          <li key={doc.id}>
            <span className={`${styles.badge} ${styles[doc.trust.replace("-", "")]}`}>
              {doc.trust}
            </span>{" "}
            [{doc.id}] {doc.title}{" "}
            <span className={styles.hint}>
              ({doc.publisher}
              {doc.addedByUser ? ", added live" : ""})
            </span>
          </li>
        ))}
      </ul>
      <h3>Quarantined ({quarantined.length})</h3>
      {quarantined.length === 0 ? (
        <p className={styles.hint}>Nothing suspicious found.</p>
      ) : (
        <ul className={styles.sources}>
          {quarantined.map(({ doc, reasons }) => (
            <li key={doc.id} className={styles.blocked}>
              <strong>
                [{doc.id}] {doc.title}
              </strong>{" "}
              <span className={styles.hint}>({doc.publisher})</span>
              <ul>
                {reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
