"use client";

import Link from "next/link";
import { PortfolioPanel } from "@/components/PortfolioPanel";
import shell from "@/components/shell/shell.module.css";
import styles from "@/components/Panels.module.css";
import { useHistory } from "@/lib/client/history";

export default function PortfolioPage() {
  const { history } = useHistory();
  const analyses = Object.values(history);

  return (
    <>
      <header className={shell.viewHead}>
        <h1>Paper portfolio</h1>
        <p>
          A risk-managed book built only from stocks you have analysed on the desk. Paper money only
          — position, sector and drawdown limits are enforced before any trade is suggested.
        </p>
      </header>
      {analyses.length === 0 ? (
        <section className={styles.panel}>
          <h2>No analysed stocks yet</h2>
          <p className={styles.hint}>
            The portfolio is built from your own research. Run a few stocks on the{" "}
            <Link href="/desk">research desk</Link>, then come back to build a risk-managed book.
          </p>
        </section>
      ) : (
        <PortfolioPanel analyses={analyses} />
      )}
    </>
  );
}
