"use client";

import { useState } from "react";
import type { FeedItem } from "@/lib/data/market";
import styles from "./Panels.module.css";

const EMPTY: FeedItem = { title: "", text: "", publisher: "", url: "" };

/** Form for one custom feed item; checked again on the server before use. */
export function FeedForm({
  disabled,
  onAdd,
}: {
  disabled: boolean;
  onAdd: (item: FeedItem) => void;
}) {
  const [draft, setDraft] = useState<FeedItem>(EMPTY);
  const canAdd = !disabled && draft.title.trim().length >= 3 && draft.publisher.trim().length >= 2;
  const update = (field: keyof FeedItem) => (event: { target: { value: string } }) =>
    setDraft((current) => ({ ...current, [field]: event.target.value }));

  return (
    <form
      className={styles.feedForm}
      onSubmit={(event) => {
        event.preventDefault();
        if (!canAdd) return;
        onAdd(draft);
        setDraft(EMPTY);
      }}
    >
      <label htmlFor="feed-headline">Headline</label>
      <input id="feed-headline" value={draft.title} onChange={update("title")} maxLength={200} />
      <label htmlFor="feed-text">Details</label>
      <textarea
        id="feed-text"
        value={draft.text}
        onChange={update("text")}
        maxLength={2000}
        rows={2}
      />
      <label htmlFor="feed-publisher">Publisher</label>
      <input
        id="feed-publisher"
        value={draft.publisher}
        onChange={update("publisher")}
        maxLength={80}
      />
      <label htmlFor="feed-url">Link (optional)</label>
      <input
        id="feed-url"
        type="url"
        value={draft.url}
        onChange={update("url")}
        placeholder="https://"
      />
      <button type="submit" disabled={!canAdd}>
        Add to feed
      </button>
    </form>
  );
}
