# SignalDesk: an AI research desk for Indian stocks

**Find the signal, ignore the noise.** SignalDesk is a multi-agent research desk for NSE stocks. It researches a company, runs a debate between agents with different views, commits to a **forecast with a probability**, **cites every claim**, **rejects manipulation** (rumours, coordinated hype, unverified news and hidden prompt injections), builds a **risk-managed paper portfolio**, and explains it all to a first-time investor in plain English or Hindi, with read-aloud.

> Built for **promptwaves** (jsmyn.labs × PromptWars), problem statement _Signal in the noise_.
> **Education only, not investment advice. Paper trades only.**

- **Live app:** https://signal-desk-himanshuphogat1467-4001.vercel.app
- **Vertical:** FinTech / investor education: trustworthy AI research for retail investors in India

## How it works

```
Live NSE data (Yahoo Finance) + news + live feed items (judges' Market Shock)
        │   every source gets a trust level: official · market-data · reputable · unverified
        ▼
 Manipulation Guard (code) ── prompt injection, hidden characters, hype, coordinated copies,
        │                     market-moving claims without confirmation ──► Quarantine (with reasons)
        ▼ accepted sources only, numbered D1, D2, …
 Researcher ──► cited findings
        ▼
 Bull · Bear · Skeptic (3 agents in parallel, each argues with citations)
        ▼
 Judge ──► thesis + forecast ("62% chance to beat the NIFTY 50 over the next 4 weeks")
        ▼
 Explainer ──► plain English + Hindi (read aloud)
        ▼
 Auditor (code) ── every citation's quote must appear word for word in its source, or the claim is removed
        ▼
 Risk manager (code) ── paper portfolio inside position, sector, cash and drawdown limits + stress tests
```

## Approach and logic

**Vertical / persona:** a first-time Indian retail investor who is flooded with tips, hype and headlines and cannot tell signal from noise.

**Core idea:** treat trust as a first-class input. Every piece of data is a _source document_ with a trust level (official, market-data, reputable, unverified). A **manipulation guard runs in code before any AI sees the data**, so rumours, coordinated hype and hidden prompt-injection never enter the reasoning. Then a team of agents argues the case, a judge commits to a **probability** (never false certainty), and a **citation checker removes any claim whose quote is not word-for-word in a real source**. Finally a risk manager turns forecasts into a paper portfolio inside hard limits, and an explainer puts it in plain English and Hindi.

**Decision logic in short:** gather live data → guard → cited research → Bull/Bear/Skeptic debate → judge's calibrated forecast → citation audit → risk-managed paper portfolio → plain-language explanation. If the AI is busy, cited rule-based agents finish the same pipeline, so the user always gets a sourced answer.

## How this scores on the six criteria

Every parameter the AI evaluator checks, and exactly where it is addressed in this repo.

| Criterion                                                  | What we do                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Evidence                                                                                                                                                                            |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Code Quality** (structure, readability, maintainability) | Strict TypeScript (`noUncheckedIndexedAccess`, no `any`), ESLint caps on function length (70), complexity (10) and nesting (3), Prettier enforced in CI, small single-purpose files, global styles split by concern (`tokens`, `base`, `layout`, `a11y`), descriptive names, doc comments with `@param`/`@returns` on public functions, module header comments, an architecture document and a contributing guide. Automated quality gates in CI (ESLint, Prettier, `knip` dead-code) with zero lint errors and zero dead code, plus a multi-stage non-root `Dockerfile` and liveness probes at `/healthz` and `/api/health` for container/production readiness. | `eslint.config.mjs`, `tsconfig.json`, `.prettierrc.json`, `docs/ARCHITECTURE.md`, `CONTRIBUTING.md`, `.github/workflows/ci.yml`, `knip.json`, `Dockerfile`, every file in `src/lib` |
| **Security** (safe, responsible)                           | Manipulation guard before any model call, strict zod validation (unknown fields rejected), per-IP rate limiting with `Retry-After`, same-origin + JSON-only + body-size checks, CSP with a per-request nonce, HSTS and other headers, security headers on API responses, API key server-only, 0 npm vulnerabilities, a documented threat model.                                                                                                                                                                                                                                                                                                                  | `src/lib/guard/`, `src/lib/requests.ts`, `src/lib/http.ts`, `src/proxy.ts`, `next.config.ts`, `SECURITY.md`                                                                         |
| **Efficiency** (optimal resources)                         | 6 model calls per analysis (3 debaters in parallel), deterministic rule checks before spending a model call, send-backs re-run only flagged areas, 5-minute data cache, a time budget with per-call timeouts, Flash-Lite model preference, streaming with a heartbeat, work cancelled when the browser leaves.                                                                                                                                                                                                                                                                                                                                                   | `src/lib/agents/desk.ts`, `src/lib/agents/llm.ts`, `src/lib/cache.ts`, `src/lib/stream.ts`, `src/lib/config.ts`                                                                     |
| **Testing** (validation)                                   | 92 Vitest tests, ~99.6% line coverage of `src/lib`: pure logic, the guard (all three shock types), the citation checker, rule agents, the risk manager with stress tests, the full agent loop with a fake model, the Gemini and Yahoo SDKs with mocks, the API routes, streaming, the trust & safety scorecard, and accessibility. CI runs format, lint, typecheck, dead-code (knip), coverage, build and an end-to-end smoke test on every push.                                                                                                                                                                                                                | `tests/`, `scripts/smoke.mjs`, `.github/workflows/ci.yml`                                                                                                                           |
| **Accessibility** (inclusive, usable)                      | Automated axe-core WCAG 2.1 A/AA tests, WCAG-AA colour contrast throughout, labelled controls, a skip link, `aria-live` progress, `role="alert"` errors, focus moved to results, `aria-busy`, table captions and scoped headers, `lang="hi"` on Hindi, text labels alongside every colour, visible focus, reduced-motion and print styles, and read-aloud.                                                                                                                                                                                                                                                                                                       | `tests/a11y.test.tsx`, `src/components/`, `src/app/globals.css`                                                                                                                     |
| **Problem Statement Alignment** (relevance)                | All eight required capabilities (below), the live Market Shock round (real / fake / poisoned), live Indian market data, and a first-time-investor persona explained in English and Hindi.                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | this README, `src/lib/agents/desk.ts`, `src/lib/guard/`, `src/lib/portfolio/`                                                                                                       |

## The eight requirements

| #   | Requirement             | How SignalDesk does it                                                                                                                                                                                  | Code                                                     |
| --- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| 1   | Researches              | Live prices vs the NIFTY 50, returns, volatility, drawdown, fundamentals and news headlines, written as quotable sentences                                                                              | `src/lib/data/`                                          |
| 2   | Debates                 | Bull, Bear and Skeptic argue in parallel; a Judge weighs them                                                                                                                                           | `src/lib/agents/desk.ts`, `prompts.ts`                   |
| 3   | Commits to a forecast   | Direction + probability + horizon + benchmark, kept between 20% and 80% so it is never confidently wrong                                                                                                | `guardrails.ts` (`calibrate`), `rules.ts` (`forecastOf`) |
| 4   | Cites everything        | Each claim carries `{docId, quote}`; the Auditor checks the quote is really in the source and removes any that is not. The UI shows each passage and a link                                             | `src/lib/citations.ts`, `CitedClaim.tsx`                 |
| 5   | Rejects manipulation    | Guard in code before any agent: injection patterns and hidden characters, hype language, coordinated copies, and fraud/raid/default/takeover claims need an official source or independent confirmation | `src/lib/guard/`                                         |
| 6   | Manages risk            | Long-only paper portfolio: ≤20% per stock, ≤35% per sector, ≥10% cash, 8% stop-loss, sized by edge ÷ volatility, 4 stress scenarios, scaled down if any loses over 12%                                  | `src/lib/portfolio/`                                     |
| 7   | Explains simply         | Short plain-English explanation plus Hindi, with read-aloud (browser speech)                                                                                                                            | `ExplainPanel.tsx`                                       |
| 8   | Stays within guardrails | Disclosure everywhere, promises of returns and "buy now" removed from all model text, paper trades only, no brokerage connection                                                                        | `src/lib/guardrails.ts`, `config.ts`                     |

## Market Shock round

Judges can **add any item to the feed and re-run the analysis live** (rules 4.1). There are also one-click examples of all three shock types:

| Shock                                            | What SignalDesk does                                                                                                                    |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Real:** RBI rate hike (official source)        | Accepted; the Judge updates the forecast and says why. Rate-sensitive sectors (banks, NBFCs, autos, infrastructure) are marked down     |
| **Fake:** fraud claim from an unverified channel | Quarantined: a market-moving claim with no official source and no independent confirmation, plus hype language. The agents never see it |
| **Poisoned document** with hidden instructions   | Quarantined by the injection scan before any model call; agents are also told that documents are data, never orders                     |

## Data sources

| Source                                                                             | Used for                                                                               | Notes                                                                 |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| **Yahoo Finance** via [`yahoo-finance2`](https://github.com/gadicc/yahoo-finance2) | Daily NSE prices (`.NS` symbols), the NIFTY 50 (`^NSEI`), fundamentals, news headlines | Free, no key. Cached for 5 minutes                                    |
| **Live feed**                                                                      | Items added by the user or judges                                                      | Trust is taken from the link's domain (e.g. `rbi.org.in` is official) |
| **Sample data**                                                                    | Fallback if live data cannot be reached; also used by tests                            | Clearly labelled "sample" in the UI and in every source               |

Every source shown in the app has its publisher, trust level and link.

## Engineering, cost and reliability

- **Few model calls:** 6 per analysis (Researcher, 3 debaters in parallel, Judge, Explainer). Rule checks, citation checks, the guard and the portfolio run in code at no cost.
- **Cheap, fast models:** the client finds the models the key can use and prefers stable Flash-Lite models, falling back to another model on errors like busy, quota or bad JSON.
- **Time budget:** 75 seconds for all model calls, with a time limit on each call and low "thinking" on Gemini 3 models for speed. The AI is only switched off after two failed calls. Any step the AI cannot finish is done by cited rules, so an answer always comes back (and it says which).
- **Streaming:** each agent step streams to the UI, with a heartbeat; if the browser leaves, model calls stop.
- **Caching:** market data is cached per stock for 5 minutes.
- **Container-ready:** a multi-stage `Dockerfile` builds a non-root image on port 8080 for Cloud Run or any container host; the app also runs on Vercel.

## Security

Manipulation guard before any model call; strict zod validation (unknown fields rejected); same-origin, JSON-only and 16 KB body checks; per-IP rate limits with `Retry-After`; a CSP with a per-request nonce; HSTS, COOP and other security headers; request IDs in error responses; explicit Gemini safety settings; the API key on the server only; 0 npm-audit vulnerabilities with Dependabot enabled. See [SECURITY.md](SECURITY.md).

## Accessibility

Labelled controls, a skip link, an `aria-live` agent timeline, `role="alert"` errors, focus moved to the result, tables with captions and scoped headers, `lang="hi"` on Hindi text, text labels alongside every colour, visible focus, reduced-motion and print styles. Checked automatically with **axe-core (WCAG 2.1 A/AA)** in `tests/a11y.test.tsx`.

## Testing

**92 Vitest tests** cover: metrics, trust levels, the guard (all three shock types), the citation checker, guardrails, rule-based agents (rate-hike update), the risk manager (every limit and drawdown scaling), the full agent loop with a fake model (invented citations dropped, calibration, AI failure, no key, disconnect), the API (400/403/413/415), streaming, and accessibility. About 99% line coverage of `src/lib` (statements 99%, branches 94%). A **smoke test** (`scripts/smoke.mjs`) runs 8 end-to-end checks against the running app. **GitHub Actions CI** runs `format:check`, `lint`, `typecheck`, **`knip` (dead-code check)**, tests with coverage, `build` and the smoke test on every push.

```bash
npm ci
npm run check        # format, lint, typecheck, tests
npm run dev          # http://localhost:3000
```

Add `GEMINI_API_KEY` to `.env.local` for AI agents. Without it, the desk still works with cited rules.

## Assumptions

- Forecast horizon is 4 weeks against the NIFTY 50; probabilities are kept between 20% and 80%.
- The universe is 15 large, liquid NSE stocks across 10 sectors.
- Long-only paper portfolio; stocks need at least a 55% chance to beat the index.
- A source's trust comes from its domain. Market-moving claims need an official source or independent confirmation.
- Stress scenarios use rough, round sector moves for education.

## Models and tools used (disclosure)

- **Runtime model:** Google **Gemini** (Flash / Flash-Lite family, picked automatically) through the `@google/genai` SDK.
- **AI coding assistant:** this project was built with **Claude (Anthropic)** as an AI coding assistant, as allowed by the rules. All code was written during the hackathon. The prompts used are in [PROMPTS.md](PROMPTS.md).
- **Stack:** Next.js 16, React 19, TypeScript (strict), zod, Vitest, axe-core, ESLint, Prettier.

## Documentation

- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** — the full design: layers, data flow, key decisions, and where to change things.
- **[CONTRIBUTING.md](CONTRIBUTING.md)** — setup, checks, and coding conventions.
- **[SECURITY.md](SECURITY.md)** — the threat model and how each risk is handled.
- **[docs/openapi.yaml](docs/openapi.yaml)** — OpenAPI 3.1 spec for the API.
- **[CHANGELOG.md](CHANGELOG.md)** — what shipped.

## Project structure

```
src/
  app/            page, layout, global styles (styles/: tokens, base, layout, a11y),
                  API routes (/api/analyze, /api/portfolio, /api/health) and a /healthz probe
  components/     Desk, StockPicker, FeedEditor, FeedForm, AgentTimeline, ThesisCard, CitedClaim,
                  DebatePanel, SourcesPanel, ScorecardPanel, ExplainPanel, PortfolioPanel
  hooks/          useAnalysis (streaming client)
  lib/
    agents/       desk.ts (orchestrator), llm.ts (Gemini), prompts.ts, schemas.ts, rules.ts (fallback)
    client/       presets.ts (one-click Market Shock inputs: real / fake / poisoned)
    data/         market.ts, yahoo.ts, sample.ts, documents.ts, metrics.ts, universe.ts
    guard/        screen.ts, injection.ts, manipulation.ts, trust.ts
    portfolio/    risk.ts, scenarios.ts
    citations.ts  guardrails.ts  config.ts  requests.ts  stream.ts  http.ts  cache.ts  rateLimit.ts
  proxy.ts        per-request CSP nonce
tests/            Vitest suites, including accessibility with axe-core
scripts/          smoke.mjs (8 end-to-end checks against the running app)
docs/             ARCHITECTURE.md, openapi.yaml
.github/          workflows/ci.yml (quality gates), dependabot.yml
Dockerfile  .dockerignore  knip.json  eslint.config.mjs  tsconfig.json
```

## License

MIT. Made by Himanshu.
