"use client";

import { SHOCK_PRESETS } from "@/lib/client/presets";
import type { FeedItem } from "@/lib/data/market";
import { MAX_FEED_ITEMS } from "@/lib/requests";
import { FeedForm } from "./FeedForm";
import styles from "./Panels.module.css";

interface Props {
  items: FeedItem[];
  busy: boolean;
  onChange: (items: FeedItem[]) => void;
}

/** Add news to the feed live (judges' Market Shock items) and re-run the desk on it. */
export function FeedEditor({ items, busy, onChange }: Props) {
  const full = items.length >= MAX_FEED_ITEMS;

  const add = (item: FeedItem) => onChange([...items, item]);

  return (
    <section className={styles.panel} aria-labelledby="feed-title">
      <h2 id="feed-title">2. Live feed (optional)</h2>
      <p className={styles.hint}>
        Add a headline, then run the desk again. Every item passes the manipulation guard first.
      </p>
      <div className={styles.chips} role="group" aria-label="Market Shock examples">
        {SHOCK_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            className={styles.chip}
            disabled={busy || full}
            onClick={() => add(preset.item)}
          >
            + {preset.label}
          </button>
        ))}
      </div>
      <FeedForm disabled={busy || full} onAdd={add} />
      {items.length > 0 && (
        <ul className={styles.feedList} aria-label="Items in the live feed">
          {items.map((item, index) => (
            <li key={`${index}-${item.title}`}>
              <span>
                <strong>{item.publisher}:</strong> {item.title}
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => onChange(items.filter((_, i) => i !== index))}
                aria-label={`Remove ${item.title}`}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
