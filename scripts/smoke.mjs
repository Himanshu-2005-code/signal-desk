// End-to-end smoke test: checks the key endpoints of a running SignalDesk against BASE_URL.
// Usage: BASE_URL=http://localhost:3000 node scripts/smoke.mjs
const base = process.env.BASE_URL ?? "http://localhost:3000";
let passed = 0;
let failed = 0;

/** Asserts a condition and records the result. */
function check(name, ok) {
  if (ok) {
    passed += 1;
    console.log(`  ok   ${name}`);
  } else {
    failed += 1;
    console.error(`  FAIL ${name}`);
  }
}

async function main() {
  const health = await fetch(`${base}/api/health`).then((response) => response.json());
  check("health returns ok", health.status === "ok");

  const page = await fetch(base);
  check("home page loads", page.status === 200);
  check(
    "home page sets a security header",
    page.headers.get("x-content-type-options") === "nosniff",
  );

  const bad = await fetch(`${base}/api/analyze`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ symbol: "NOT_A_STOCK" }),
  });
  check("invalid symbol is rejected", bad.status === 400);

  const wrongType = await fetch(`${base}/api/analyze`, { method: "POST", body: "x" });
  check("non-JSON body is rejected", wrongType.status === 415);

  const analyze = await fetch(`${base}/api/analyze`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ symbol: "RELIANCE.NS", feed: [] }),
  });
  const text = await analyze.text();
  const lines = text
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
  const result = lines.find((line) => line.type === "result");
  check("analyze streams a result", Boolean(result));
  check("forecast has a probability", result?.analysis?.thesis?.forecast?.probability > 0);
  check("every citation is verified", result?.analysis?.citationReport?.accuracy === 1);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
