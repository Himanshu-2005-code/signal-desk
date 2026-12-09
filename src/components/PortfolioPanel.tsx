"use client";

import { useState } from "react";
import { RISK_LIMITS } from "@/lib/config";
import { formatPercent } from "@/lib/data/metrics";
import type { Portfolio } from "@/lib/portfolio/risk";
import type { Analysis } from "@/lib/types";
import styles from "./Panels.module.css";

const pct = (fraction: number) => `${(fraction * 100).toFixed(1)}%`;

function candidatesOf(analyses: Analysis[]) {
  return analyses.map((analysis) => ({
    symbol: analysis.stock.symbol,
    name: analysis.stock.name,
    sector: analysis.stock.sector,
    direction: analysis.thesis.forecast.direction,
    probability: analysis.thesis.forecast.probability,
    volatility: analysis.volatility,
  }));
}

/** Builds and shows the risk-managed paper portfolio from every stock analysed so far. */
export function PortfolioPanel({ analyses }: { analyses: Analysis[] }) {
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [error, setError] = useState<string | null>(null);

  const build = async () => {
    setError(null);
    const response = await fetch("/api/portfolio", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ candidates: candidatesOf(analyses) }),
    });
    const data = (await response.json()) as Portfolio & { error?: string };
    if (!response.ok) setError(data.error ?? "Could not build the portfolio.");
    else setPortfolio(data);
  };

  return (
    <section className={styles.panel} aria-labelledby="portfolio-title">
      <h2 id="portfolio-title">3. Paper portfolio</h2>
      <p className={styles.hint}>
        Limits: max {pct(RISK_LIMITS.maxPositionWeight)} per stock,{" "}
        {pct(RISK_LIMITS.maxSectorWeight)} per sector, at least {pct(RISK_LIMITS.minCashWeight)}{" "}
        cash, stress losses capped at {pct(RISK_LIMITS.maxDrawdown)}.
      </p>
      <button
        type="button"
        className={styles.primary}
        onClick={build}
        disabled={analyses.length === 0}
      >
        Build from {analyses.length} analysed stock{analyses.length === 1 ? "" : "s"}
      </button>
      {error && <p role="alert">{error}</p>}
      {portfolio && <PortfolioView portfolio={portfolio} />}
    </section>
  );
}

function PortfolioView({ portfolio }: { portfolio: Portfolio }) {
  return (
    <>
      <table className={styles.table}>
        <caption>Positions (paper money only)</caption>
        <thead>
          <tr>
            <th scope="col">Stock</th>
            <th scope="col">Sector</th>
            <th scope="col">Weight</th>
            <th scope="col">Stop-loss</th>
          </tr>
        </thead>
        <tbody>
          {portfolio.positions.map((position) => (
            <tr key={position.symbol}>
              <th scope="row">{position.name}</th>
              <td>{position.sector}</td>
              <td>{pct(position.weight)}</td>
              <td>-{pct(position.stopLoss)}</td>
            </tr>
          ))}
          <tr>
            <th scope="row">Cash</th>
            <td>—</td>
            <td>{pct(portfolio.cash)}</td>
            <td>—</td>
          </tr>
        </tbody>
      </table>
      <table className={styles.table}>
        <caption>Stress tests</caption>
        <thead>
          <tr>
            <th scope="col">Scenario</th>
            <th scope="col">Portfolio change</th>
          </tr>
        </thead>
        <tbody>
          {portfolio.stress.map((result) => (
            <tr key={result.scenario}>
              <th scope="row">{result.scenario}</th>
              <td>{formatPercent(result.change)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul>
        {portfolio.notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </>
  );
}
