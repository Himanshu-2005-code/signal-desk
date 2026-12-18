import Link from "next/link";
import { Ticker } from "@/components/landing/Ticker";
import { DISCLOSURE } from "@/lib/config";

const AGENTS = [
  {
    role: "Researcher",
    job: "Gathers prices, filings, fundamentals and news, and writes only what the sources support.",
  },
  { role: "Bull", job: "Makes the strongest honest case to buy, every point tied to a citation." },
  { role: "Bear", job: "Makes the strongest honest case to avoid, stress-testing the bull." },
  {
    role: "Skeptic",
    job: "Hunts for rumours, hype and injected instructions, and quarantines them.",
  },
  {
    role: "Judge",
    job: "Weighs the debate, sets a calibrated probability and explains the verdict.",
  },
];

const TRUST = [
  {
    title: "Cited, not guessed",
    body: "Every claim links back to the source sentence it came from. If the desk can't cite it, it doesn't say it.",
  },
  {
    title: "Manipulation-resistant",
    body: "A dedicated skeptic screens the feed for pump-and-dump rumours and prompt injection, and quarantines anything it can't trust.",
  },
  {
    title: "Calibrated forecasts",
    body: "Probabilities are held inside a deliberate band, so the desk is useful without ever being confidently wrong.",
  },
  {
    title: "Risk-managed paper book",
    body: "Positions respect per-stock, per-sector, cash and drawdown limits, and are stress-tested before they're suggested. Paper money only.",
  },
];

function Method() {
  return (
    <section className="section">
      <div className="sectionHead">
        <h2>Five agents, one verdict</h2>
        <p>
          The desk runs as a pipeline. Each agent has a narrow job and hands its work to the next,
          so the reasoning is legible from question to conclusion.
        </p>
      </div>
      <div className="pipeline">
        {AGENTS.map((agent, index) => (
          <article className="step" key={agent.role}>
            <span className="no">{String(index + 1).padStart(2, "0")}</span>
            <h3>{agent.role}</h3>
            <p>{agent.job}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function Trust() {
  return (
    <section className="section">
      <div className="sectionHead">
        <h2>Built to be trusted, not just impressive</h2>
        <p>The point of the desk is research you can check and act on, not a confident guess.</p>
      </div>
      <div className="trust">
        {TRUST.map((item) => (
          <div className="trustItem" key={item.title}>
            <h3>{item.title}</h3>
            <p>{item.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function Landing() {
  return (
    <div className="landing">
      <header className="mast">
        <Link href="/" className="brand">
          Signal<b>Desk</b>
        </Link>
        <nav className="mastRight">
          <Link href="/markets">Live markets</Link>
          <Link href="/desk">Open the research desk</Link>
        </nav>
      </header>

      <section className="hero">
        <div className="heroInner">
          <p className="kicker">Multi-agent equity research for Indian markets</p>
          <h1>Find the signal. Ignore the noise.</h1>
          <p className="lede">
            A Researcher, a Bull, a Bear, a Skeptic and a Judge study an NSE stock together — citing
            every claim, rejecting rumours and hidden instructions, and explaining the verdict in
            plain English or Hindi.
          </p>
          <div className="heroActions">
            <Link href="/desk" className="btnPrimary">
              Open the research desk
            </Link>
            <Link href="/markets" className="btnGhost">
              See live markets
            </Link>
          </div>
        </div>
        <Ticker />
      </section>

      <main id="main">
        <Method />
        <Trust />
      </main>

      <div className="ctaBand">
        <div className="ctaInner">
          <h2>Research a stock in the time it takes to read a headline.</h2>
          <Link href="/desk" className="btnPrimary">
            Open the research desk
          </Link>
        </div>
      </div>

      <footer className="landingFoot">
        <p>
          <strong>Disclosure:</strong> {DISCLOSURE}
        </p>
        <p>Data: Yahoo Finance (NSE prices, news, fundamentals). Built by Himanshu.</p>
      </footer>
    </div>
  );
}
