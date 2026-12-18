"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { MarketRow, MarketsBoard as Board } from "@/app/api/markets/route";
import css from "./Markets.module.css";
import { Sparkline } from "./Sparkline";

const REFRESH_MS = 60_000;

type SortKey = "name" | "sector" | "price" | "changePercent";
type SortDir = "asc" | "desc";

function pct(value: number): string {
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}
function price(value: number): string {
  return value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function dirClass(value: number): string {
  return (value >= 0 ? css.up : css.down) ?? "";
}

function sectorAverages(rows: MarketRow[]) {
  const groups = new Map<string, number[]>();
  for (const row of rows) {
    const list = groups.get(row.sector) ?? [];
    list.push(row.changePercent);
    groups.set(row.sector, list);
  }
  return [...groups.entries()]
    .map(([sector, moves]) => ({
      sector,
      avg: moves.reduce((sum, move) => sum + move, 0) / moves.length,
    }))
    .sort((first, second) => second.avg - first.avg);
}

async function fetchBoard(): Promise<Board | null> {
  try {
    const res = await fetch("/api/markets", { cache: "no-store" });
    return res.ok ? ((await res.json()) as Board) : null;
  } catch {
    return null;
  }
}

function sortRows(rows: MarketRow[], sort: { key: SortKey; dir: SortDir }): MarketRow[] {
  const direction = sort.dir === "asc" ? 1 : -1;
  return [...rows].sort((first, second) => {
    if (sort.key === "name") return direction * first.name.localeCompare(second.name);
    if (sort.key === "sector") return direction * first.sector.localeCompare(second.sector);
    return direction * (first[sort.key] - second[sort.key]);
  });
}

function MoverList({ title, rows }: { title: string; rows: MarketRow[] }) {
  return (
    <div className={css.moverGroup}>
      <h3>{title}</h3>
      <ul className={css.moverList}>
        {rows.map((row) => (
          <li key={row.symbol}>
            <span className={css.moverSym}>{row.symbol.replace(".NS", "")}</span>
            <Sparkline values={row.spark} up={row.changePercent >= 0} width={64} height={22} />
            <span className={`${css.moverPct} ${dirClass(row.changePercent)}`}>
              {pct(row.changePercent)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SectorBars({ rows }: { rows: MarketRow[] }) {
  const sectors = useMemo(() => sectorAverages(rows), [rows]);
  const peak = Math.max(0.1, ...sectors.map((entry) => Math.abs(entry.avg)));

  return (
    <div className={css.sectors}>
      {sectors.map((entry) => {
        const upward = entry.avg >= 0;
        const width = (Math.abs(entry.avg) / peak) * 100;
        return (
          <div key={entry.sector} className={css.sectorRow}>
            <span className={css.sectorName}>{entry.sector}</span>
            <span className={css.sectorBarTrack}>
              <span
                className={`${css.sectorBar} ${upward ? css.up : css.down}`}
                style={{
                  width: `${width}%`,
                  left: upward ? "50%" : undefined,
                  right: upward ? undefined : "50%",
                }}
              />
            </span>
            <span className={`${css.sectorVal} ${dirClass(entry.avg)}`}>{pct(entry.avg)}</span>
          </div>
        );
      })}
    </div>
  );
}

function BoardTable({
  rows,
  sort,
  onSort,
}: {
  rows: MarketRow[];
  sort: { key: SortKey; dir: SortDir };
  onSort: (key: SortKey) => void;
}) {
  const ariaSort = (key: SortKey): "ascending" | "descending" | undefined => {
    if (sort.key !== key) return undefined;
    return sort.dir === "asc" ? "ascending" : "descending";
  };
  const columns: Array<{ key: SortKey; label: string }> = [
    { key: "name", label: "Stock" },
    { key: "sector", label: "Sector" },
    { key: "price", label: "Last (₹)" },
    { key: "changePercent", label: "Change" },
  ];

  return (
    <div className={css.tableWrap}>
      <table className={css.grid}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                onClick={() => onSort(column.key)}
                aria-sort={ariaSort(column.key)}
              >
                {column.label}
              </th>
            ))}
            <th>30-day trend</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.symbol}>
              <td>
                <span className={css.name}>{row.name}</span>
                <br />
                <span className={css.sym}>{row.symbol.replace(".NS", "")}</span>
              </td>
              <td className={css.sector}>{row.sector}</td>
              <td>{price(row.price)}</td>
              <td className={`${css.chgCell} ${dirClass(row.changePercent)}`}>
                {pct(row.changePercent)}
              </td>
              <td className={css.sparkCell}>
                <Sparkline values={row.spark} up={row.changePercent >= 0} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TopRow({
  movers,
  rows,
}: {
  movers: { gainers: MarketRow[]; losers: MarketRow[] };
  rows: MarketRow[];
}) {
  return (
    <div className={css.topRow}>
      <section className={css.block}>
        <div className={css.blockHead}>
          <h2>Top movers</h2>
          <span className={css.meta}>Biggest gainers and losers today</span>
        </div>
        <div className={css.movers}>
          <MoverList title="Gainers" rows={movers.gainers} />
          <MoverList title="Losers" rows={movers.losers} />
        </div>
      </section>
      <section className={css.block}>
        <div className={css.blockHead}>
          <h2>Sector performance</h2>
          <span className={css.meta}>Average move by sector</span>
        </div>
        <SectorBars rows={rows} />
      </section>
    </div>
  );
}

export function MarketsBoard() {
  const [board, setBoard] = useState<Board | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({
    key: "changePercent",
    dir: "desc",
  });

  // Manual refresh shows a transient state; this runs from a click, not an effect.
  const refresh = useCallback(async () => {
    setRefreshing(true);
    const next = await fetchBoard();
    if (next) setBoard(next);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    let alive = true;
    const run = async () => {
      const next = await fetchBoard();
      if (alive && next) setBoard(next);
    };
    run();
    const id = setInterval(run, REFRESH_MS);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  const rows = useMemo(() => board?.rows ?? [], [board]);
  const sorted = useMemo(() => sortRows(rows, sort), [rows, sort]);
  const movers = useMemo(() => {
    const byChange = [...rows].sort((first, second) => second.changePercent - first.changePercent);
    return { gainers: byChange.slice(0, 4), losers: byChange.slice(-4).reverse() };
  }, [rows]);

  const toggleSort = (key: SortKey) =>
    setSort((current) => ({
      key,
      dir: current.key === key && current.dir === "desc" ? "asc" : "desc",
    }));

  if (!board) {
    return <p className={css.loading}>Loading the live NSE board…</p>;
  }

  return (
    <div className={css.board}>
      <TopRow movers={movers} rows={rows} />

      <section className={css.block}>
        <div className={css.blockHead}>
          <h2>NSE board</h2>
          <button className={css.refresh} onClick={refresh} disabled={refreshing} type="button">
            {refreshing ? "Refreshing…" : "Refresh"}
          </button>
        </div>
        <BoardTable rows={sorted} sort={sort} onSort={toggleSort} />
      </section>
    </div>
  );
}
