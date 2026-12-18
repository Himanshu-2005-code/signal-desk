"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { Analysis } from "@/lib/types";

const KEY = "signaldesk:history:v1";
const EMPTY = "{}";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function getSnapshot(): string {
  return window.localStorage.getItem(KEY) ?? EMPTY;
}

function getServerSnapshot(): string {
  return EMPTY;
}

/** Notifies this tab's subscribers; a native storage event only fires in other tabs. */
function announce(): void {
  window.dispatchEvent(new StorageEvent("storage", { key: KEY }));
}

function parse(raw: string): Record<string, Analysis> {
  try {
    return JSON.parse(raw) as Record<string, Analysis>;
  } catch {
    return {};
  }
}

/** Reads saved analyses from the browser, keyed by symbol. Safe on the server (returns {}). */
export function loadHistory(): Record<string, Analysis> {
  if (typeof window === "undefined") return {};
  return parse(getSnapshot());
}

/** Analyses the user has run in this browser, shared across the Desk and Portfolio views. */
export function useHistory() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const history = useMemo(() => parse(raw), [raw]);

  const save = useCallback((analysis: Analysis) => {
    const next = { ...parse(getSnapshot()), [analysis.stock.symbol]: analysis };
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
      announce();
    } catch {
      /* storage full or unavailable */
    }
  }, []);

  const clear = useCallback(() => {
    try {
      window.localStorage.removeItem(KEY);
      announce();
    } catch {
      /* ignore */
    }
  }, []);

  return { history, save, clear };
}
