"use client";

import { UNIVERSE } from "@/lib/data/universe";
import styles from "./Panels.module.css";

interface Props {
  symbol: string;
  busy: boolean;
  onSymbol: (symbol: string) => void;
  onAnalyze: () => void;
  onCancel: () => void;
}

/** Choose an NSE stock and start the desk. */
export function StockPicker({ symbol, busy, onSymbol, onAnalyze, onCancel }: Props) {
  return (
    <section className={styles.panel} aria-labelledby="picker-title">
      <h2 id="picker-title">1. Pick a stock</h2>
      <div className={styles.row}>
        <label htmlFor="symbol" className={styles.label}>
          NSE stock
        </label>
        <select
          id="symbol"
          value={symbol}
          onChange={(event) => onSymbol(event.target.value)}
          disabled={busy}
        >
          {UNIVERSE.map((stock) => (
            <option key={stock.symbol} value={stock.symbol}>
              {stock.name} ({stock.symbol.replace(".NS", "")}) · {stock.sector}
            </option>
          ))}
        </select>
        <button type="button" className={styles.primary} onClick={onAnalyze} disabled={busy}>
          {busy ? "Researching…" : "Run research desk"}
        </button>
        {busy && (
          <button type="button" className={styles.stop} onClick={onCancel}>
            Stop
          </button>
        )}
      </div>
    </section>
  );
}
