"use client";

import { useEffect, useState } from "react";
import type { MarketsBoard } from "@/app/api/markets/route";
import shell from "./shell.module.css";

const REFRESH_MS = 60_000;

function pct(value: number): string {
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

/** Slim rail that keeps the NIFTY 50 benchmark and data mode in view across the workspace. */
export function MarketRail() {
  const [board, setBoard] = useState<MarketsBoard | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch("/api/markets", { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as MarketsBoard;
          if (alive) setBoard(data);
        }
      } catch {
        /* keep last good board */
      }
    };
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  if (!board) {
    return (
      <div className={shell.marketRail}>
        <span className={shell.state}>
          <span className={shell.dot} aria-hidden="true" /> Connecting…
        </span>
      </div>
    );
  }

  const bench = board.benchmark;
  const open = board.marketState === "REGULAR";
  const live = board.mode === "live";

  return (
    <div className={shell.marketRail}>
      <span className={shell.bench}>
        <span className={shell.benchName}>NIFTY 50</span>
        <span className={shell.benchPrice}>
          {bench.price.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
        </span>
        <span className={bench.changePercent >= 0 ? shell.up : shell.down}>
          {pct(bench.changePercent)}
        </span>
      </span>
      <span className={shell.state}>
        <span className={`${shell.dot} ${open ? shell.open : ""}`} aria-hidden="true" />
        {open ? "Market open" : "Market closed"}
      </span>
      <span className={shell.mode}>
        Data: <b>{live ? "Live · Yahoo Finance" : "Sample"}</b>
        {" · "}
        {new Date(board.asOf).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
      </span>
    </div>
  );
}
