import { MarketsBoard } from "@/components/markets/MarketsBoard";
import shell from "@/components/shell/shell.module.css";

export const metadata = { title: "Live markets — SignalDesk" };

export default function MarketsPage() {
  return (
    <>
      <header className={shell.viewHead}>
        <h1>Live markets</h1>
        <p>
          Live NSE prices across the desk&rsquo;s universe, refreshed automatically. Scan the
          movers, read sector rotation at a glance, then take any name to the research desk.
        </p>
      </header>
      <MarketsBoard />
    </>
  );
}
