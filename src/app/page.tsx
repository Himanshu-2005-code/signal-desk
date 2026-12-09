import { connection } from "next/server";
import { Desk } from "@/components/Desk";
import { DISCLOSURE } from "@/lib/config";

export default async function Home() {
  await connection();
  return (
    <>
      <header className="site-header">
        <p className="eyebrow">Multi-agent research · Live NSE data · Google Gemini</p>
        <h1>Find the signal. Ignore the noise.</h1>
        <p className="lede">
          A Researcher, a Bull, a Bear, a Skeptic and a Judge study an Indian stock, cite every
          claim, reject rumours and hidden instructions, and explain the result in plain English or
          Hindi.
        </p>
        <div className="header-marks" aria-hidden="true">
          <span>Cited, not guessed</span>
          <span>Manipulation-resistant</span>
          <span>Risk-managed paper portfolio</span>
        </div>
      </header>
      <main id="main">
        <Desk />
      </main>
      <footer className="site-footer">
        <p>
          <strong>Disclosure:</strong> {DISCLOSURE}
        </p>
        <p>Data: Yahoo Finance (NSE prices, news, fundamentals). Made by Himanshu.</p>
      </footer>
    </>
  );
}
