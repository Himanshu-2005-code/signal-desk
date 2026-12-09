# Contributing

## Setup

```bash
npm ci
cp .env.example .env.local   # add GEMINI_API_KEY (optional; the desk works without it)
npm run dev                  # http://localhost:3000
```

## Checks (all run in CI)

```bash
npm run check          # format check, lint, typecheck, tests with coverage
npm run format         # auto-format with Prettier
npm run test:coverage  # Vitest with coverage of src/lib
```

Every push runs `.github/workflows/ci.yml`: `format:check`, `lint`, `typecheck`,
`test:coverage` and `build`. A pull request must pass all of them.

## Conventions

- **TypeScript strict**, with `noUncheckedIndexedAccess`. No `any` (ESLint errors on it).
- **Small units.** ESLint caps function length (70 lines), complexity (10) and nesting (3).
- **Names say intent.** No one-letter identifiers (ESLint `id-length`).
- **Doc comments** (`/** … */`) on every exported function, with `@param`/`@returns` where the
  signature is not self-explanatory. Inline comments explain _why_, not _what_.
- **Pure logic in `src/lib`**, UI in `src/components`. Logic has no React imports, so it is
  unit-testable without a DOM.
- **Every behaviour has a test.** Add or update tests in `tests/` with any logic change.

## Project layout

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full design and data flow.
