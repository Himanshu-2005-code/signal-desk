# Security

| Risk                                   | Protection                                                                                                                                                          | Where                                                     |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Prompt injection in news or feed items | Injection patterns and hidden characters are detected in code and the document is quarantined; accepted text is cleaned; agents are told `<documents>` is data only | `src/lib/guard/injection.ts`, `src/lib/agents/prompts.ts` |
| Rumours and fake news                  | Market-moving claims need an official source or independent confirmation; hype and coordinated copies are quarantined with reasons                                  | `src/lib/guard/manipulation.ts`, `screen.ts`              |
| Hallucinated facts                     | Every citation is checked word for word against its source; unsupported claims are removed                                                                          | `src/lib/citations.ts`                                    |
| Harmful financial advice               | Promises of returns and calls to trade are removed from model text; disclosure on every page; paper trades only                                                     | `src/lib/guardrails.ts`                                   |
| Bad input                              | Strict zod schemas (unknown fields rejected, length limits, `http(s)` links only, at most 5 feed items)                                                             | `src/lib/requests.ts`                                     |
| Abuse                                  | Per-IP rate limit, 16 KB body limit (header and real size), JSON only, same-origin check, time budget on model calls                                                | `src/lib/http.ts`, `rateLimit.ts`, API routes             |
| XSS and clickjacking                   | CSP with a per-request nonce, `frame-ancestors 'none'`, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS; React escapes all text         | `src/proxy.ts`, `next.config.ts`                          |
| Key leaks                              | `GEMINI_API_KEY` is read only on the server, never logged or sent to the browser; `.env*` is git-ignored                                                            | `src/lib/agents/llm.ts`                                   |

Report problems through a GitHub issue titled "Security" (no secrets, please).
