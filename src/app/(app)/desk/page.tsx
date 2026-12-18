import { connection } from "next/server";
import { Desk } from "@/components/Desk";
import shell from "@/components/shell/shell.module.css";

export const metadata = { title: "Research desk — SignalDesk" };

export default async function DeskPage() {
  await connection();
  return (
    <>
      <header className={shell.viewHead}>
        <h1>Research desk</h1>
        <p>
          Pick an NSE stock and run the five agents. Every claim is cited, rumours and injected
          instructions are quarantined, and the forecast is deliberately kept inside a calibrated
          band.
        </p>
      </header>
      <Desk />
    </>
  );
}
