import type { Argument, SourceDoc } from "@/lib/types";
import { CitedClaim } from "./CitedClaim";
import styles from "./Panels.module.css";

const TITLES = { bull: "🐂 Bull", bear: "🐻 Bear", skeptic: "🔍 Skeptic" } as const;

/** The three debaters side by side. */
export function DebatePanel({
  debate,
  docs,
}: {
  debate: Argument[];
  docs: Map<string, SourceDoc>;
}) {
  return (
    <section className={styles.panel} aria-labelledby="debate-title">
      <h2 id="debate-title">The debate</h2>
      <div className={styles.debate}>
        {debate.map((side) => (
          <article key={side.stance} aria-label={side.stance}>
            <h3>{TITLES[side.stance]}</h3>
            <p>{side.summary}</p>
            <ul className={styles.claims}>
              {side.claims.map((claim, index) => (
                <CitedClaim key={index} claim={claim} docs={docs} />
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
