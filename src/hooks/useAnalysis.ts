"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FeedItem } from "@/lib/data/market";
import { readLines } from "@/lib/client/ndjson";
import type { StreamMessage } from "@/lib/stream";
import type { Analysis, DeskEvent } from "@/lib/types";

/** Runs one analysis through the streaming API and exposes its live progress. */
export function useAnalysis() {
  const [events, setEvents] = useState<DeskEvent[]>([]);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef<AbortController | null>(null);

  useEffect(() => () => inFlight.current?.abort(), []);

  /** Stops an analysis in progress; the partial progress stays on screen. */
  const cancel = useCallback(() => {
    inFlight.current?.abort();
    setBusy(false);
  }, []);

  const run = useCallback(async (symbol: string, feed: FeedItem[]): Promise<Analysis | null> => {
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;
    setBusy(true);
    setEvents([]);
    setAnalysis(null);
    setError(null);
    let result: Analysis | null = null;
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symbol, feed }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "The desk is not available right now.");
      }
      await readLines(response.body, (line) => {
        const message = line as StreamMessage;
        if (message.type === "event") setEvents((list) => [...list, message.event]);
        if (message.type === "result") result = message.analysis;
        if (message.type === "error") setError(message.message);
      });
      setAnalysis(result);
    } catch (caught) {
      if (!controller.signal.aborted)
        setError(caught instanceof Error ? caught.message : "Something went wrong.");
    } finally {
      if (inFlight.current === controller) setBusy(false);
    }
    return result;
  }, []);

  return { events, analysis, error, busy, run, cancel };
}
