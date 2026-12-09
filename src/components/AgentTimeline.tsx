import type { DeskEvent } from "@/lib/types";
import styles from "./Panels.module.css";

const STATUS_LABEL: Record<DeskEvent["status"], string> = {
  working: "working",
  done: "done",
  warning: "attention",
};

/** Each agent's step as it happens, announced politely to screen readers. */
export function AgentTimeline({ events, busy }: { events: DeskEvent[]; busy: boolean }) {
  if (events.length === 0) return null;
  return (
    <section className={styles.panel} aria-labelledby="timeline-title">
      <h2 id="timeline-title">Agents at work</h2>
      <ol className={styles.timeline} aria-live="polite" aria-busy={busy}>
        {events.map((event, index) => (
          <li key={index} className={styles[event.status]}>
            <strong>{event.agent}</strong>
            <span className={styles.visuallyHidden}> ({STATUS_LABEL[event.status]})</span>:{" "}
            {event.message}
          </li>
        ))}
      </ol>
    </section>
  );
}
