"use client";

import { useEffect, useState } from "react";
import type { MarketsBoard } from "@/app/api/markets/route";

/** A live NSE ticker for the hero. Doubles its items so the marquee loops seamlessly. */
export function Ticker() {
  const [rows, setRows] = useState<MarketsBoard["rows"]>([]);

  useEffect(() => {
    let alive = true;
    fetch("/api/markets", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((board: MarketsBoard | null) => {
        if (alive && board) setRows(board.rows);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (rows.length === 0) return null;
  const loop = [...rows, ...rows];

  return (
    <div className="tickerWrap">
      <span className="label">NSE</span>
      <div className="ticker">
        {loop.map((row, index) => (
          <span className="tickItem" key={`${row.symbol}-${index}`}>
            <b>{row.symbol.replace(".NS", "")}</b>
            {row.price.toLocaleString("en-IN", { maximumFractionDigits: 2 })}{" "}
            <span className={row.changePercent >= 0 ? "up" : "down"}>
              {row.changePercent >= 0 ? "+" : ""}
              {row.changePercent.toFixed(2)}%
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
