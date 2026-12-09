import type { Claim, SourceDoc } from "@/lib/types";
import styles from "./Panels.module.css";

/** A claim with its sources; opening a citation shows the exact passage and a link. */
export function CitedClaim({ claim, docs }: { claim: Claim; docs: Map<string, SourceDoc> }) {
  return (
    <li className={styles.claim}>
      <span>{claim.text}</span>
      {claim.citations.map((citation, index) => {
        const doc = docs.get(citation.docId);
        return (
          <details key={`${citation.docId}-${index}`} className={styles.citation}>
            <summary aria-label={`Source ${citation.docId}${doc ? `, ${doc.publisher}` : ""}`}>
              [{citation.docId}]
            </summary>
            <blockquote>“{citation.quote}”</blockquote>
            {doc && (
              <p>
                {doc.publisher} · {doc.trust}
                {doc.url && (
                  <>
                    {" · "}
                    <a href={doc.url} target="_blank" rel="noopener noreferrer">
                      open source
                    </a>
                  </>
                )}
              </p>
            )}
          </details>
        );
      })}
    </li>
  );
}
