# Architecture

This document explains how SignalDesk is structured, how data flows through it, and the key
design decisions behind it. It is written for a new engineer picking up the codebase.

## 1. Goal and guiding principle

Build an AI research desk for Indian stocks that is **right, sourced, and hard to fool**. The
guiding principle is **trust as a first-class input**: every fact is a `SourceDoc` with a trust
level, a manipulation guard runs in code before any model sees the data, and every claim is
verified against its source after the model produces it. The AI is powerful but never trusted
blindly, it is wrapped in deterministic checks on both sides.

## 2. Layers

```
┌──────────────────────────────────────────────────────────────────────┐
│ UI (src/app, src/components, src/hooks)                               │
│   Streams agent steps live, renders cited claims, debate, sources,    │
│   portfolio and a bilingual explanation.                              │
├──────────────────────────────────────────────────────────────────────┤
│ API (src/app/api/*)                                                   │
│   /analyze  → validates, rate-limits, streams the analysis (NDJSON)   │
│   /portfolio→ builds the risk-managed paper portfolio                 │
│   /health   → liveness + whether the model is configured              │
├──────────────────────────────────────────────────────────────────────┤
│ Orchestration (src/lib/agents)                                        │
│   ResearchDesk runs Guard → Researcher → Bull/Bear/Skeptic → Judge    │
│   → Explainer → Auditor. Any AI step that fails is replaced by a      │
│   cited rule-based agent, so a sourced answer always returns.         │
├──────────────────────────────────────────────────────────────────────┤
│ Trust and correctness (src/lib/guard, citations.ts, guardrails.ts)   │
│   Manipulation guard (before), citation checker (after), output       │
│   guardrails (always).                                                │
├──────────────────────────────────────────────────────────────────────┤
│ Data (src/lib/data)                                                   │
│   Live NSE data via Yahoo Finance; labelled sample data as fallback.  │
├──────────────────────────────────────────────────────────────────────┤
│ Risk (src/lib/portfolio)                                              │
│   Position/sector/cash/drawdown limits, sizing by edge, stress tests. │
└──────────────────────────────────────────────────────────────────────┘
```

## 3. Data flow for one analysis

1. **Gather** (`data/market.ts`): fetch live prices (stock + NIFTY 50), fundamentals and news.
   Each becomes a `SourceDoc` numbered `D1, D2, …` with a trust level. User feed items are
   appended. Live failure falls back to labelled sample data.
2. **Guard** (`guard/screen.ts`): every document is screened for prompt injection, hidden
   characters, hype, coordinated copies, and market-moving claims that lack confirmation.
   Unsafe documents are quarantined with reasons; accepted ones are cleaned.
3. **Research** (`agents/desk.ts` + Gemini): extract cited findings.
4. **Debate**: Bull, Bear and Skeptic argue in parallel, each with citations.
5. **Judge**: weigh the debate, commit to a direction and a calibrated probability (0.2–0.8).
6. **Explain**: plain English and Hindi for a first-time investor.
7. **Audit** (`citations.ts`): every citation's quote must appear word-for-word in its source.
   Claims that fail are removed and recorded. The result reports the citation accuracy.
8. **Portfolio** (`portfolio/risk.ts`, on demand): turn forecasts into a paper portfolio inside
   hard limits, then stress-test it.

## 4. Key design decisions

| Decision                                  | Why                                                                                                                                           |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Guard in code, before the model           | A model told "ignore this" can still be swayed. Removing manipulation deterministically is stronger than asking the model to resist it.       |
| Citation checker in code, after the model | The only reliable defence against hallucination is to verify each quote against the source text.                                              |
| Rule-based fallback for every agent       | Free model quotas are small and models get busy. The desk must always return a sourced answer, so each AI step has a deterministic twin.      |
| Probabilities clamped to 0.2–0.8          | Avoids false certainty. A research desk that says "99%" is untrustworthy.                                                                     |
| Trust from the source's domain            | Official (regulator/exchange), market-data, reputable publisher, or unverified. Aggregator-hosted stories are judged by their real publisher. |
| Streaming (NDJSON)                        | The user sees each agent work in real time, which is also how judges watch a live Market Shock re-run.                                        |

## 5. Reliability and cost

- **6 model calls** per analysis (Researcher, 3 debaters in parallel, Judge, Explainer).
- A **time budget** (`config.ts`) bounds all model calls; each call also has its own timeout.
- The client **discovers** the models the key can use and prefers fast Flash-Lite models, with
  failover on busy/quota/bad-JSON errors.
- Market data is **cached** per stock for 5 minutes.
- If the browser disconnects, the stream cancels and the agents stop.

## 6. Testing strategy

Pure functions (metrics, guard, citations, risk, rules) are unit-tested directly. The agent loop
is tested with a **fake model** that returns one real and one invented citation, proving the
auditor drops the invention and the calibration clamps the probability. External SDKs (Gemini,
Yahoo Finance) are tested with **mocked clients**. UI components are checked with **axe-core**
for WCAG 2.1 A/AA. CI runs format, lint, typecheck, coverage and build on every push.

## 7. Where to change things

| Want to…                     | Edit                                            |
| ---------------------------- | ----------------------------------------------- |
| Add a stock                  | `data/universe.ts`                              |
| Change a risk limit          | `config.ts` (`RISK_LIMITS`)                     |
| Add a manipulation rule      | `guard/manipulation.ts` or `guard/injection.ts` |
| Change what an agent is told | `agents/prompts.ts`                             |
| Add a stress scenario        | `portfolio/scenarios.ts`                        |
| Change the forecast horizon  | `config.ts` (`FORECAST_HORIZON_WEEKS`)          |
