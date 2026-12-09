# Changelog

All notable changes to SignalDesk. This project was built during the promptwaves hackathon
(9–10 December 2026).

## [1.0.0] — 2026-12-09

### Added

- Multi-agent research desk: Researcher, Bull, Bear, Skeptic, Judge, Explainer.
- Manipulation guard in code: prompt-injection and hidden-character detection, hype and
  coordinated-copy detection, and confirmation requirements for market-moving claims.
- Citation checker that verifies every quote against its source and drops unsupported claims.
- Live NSE market data via Yahoo Finance, with labelled sample data as a fallback.
- Risk-managed paper portfolio with position, sector, cash and drawdown limits, plus five
  stress scenarios including a severe-crash test.
- Calibrated probabilistic forecasts (0.2–0.8) with output guardrails.
- Plain-English and Hindi explanations with read-aloud.
- Live feed with one-click Market Shock examples (real, fake, poisoned) and live re-run.
- Streaming NDJSON API with a heartbeat, cancellation and a rule-based fallback for every agent.

### Security

- Strict zod validation, per-IP rate limiting with `Retry-After`, same-origin and body-size
  checks, CSP with a per-request nonce, HSTS, COOP, request IDs in errors, and explicit Gemini
  safety settings. API key server-only. 0 npm audit vulnerabilities.

### Quality

- Strict TypeScript, ESLint, Prettier, knip dead-code check, 90 tests at ~99.6% line coverage,
  axe-core accessibility tests, GitHub Actions CI and Dependabot.
