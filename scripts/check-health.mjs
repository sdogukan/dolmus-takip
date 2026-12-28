#!/usr/bin/env node
// Operator check: calls the public health endpoint and exits non-zero when it is not healthy.
// Usage: node scripts/check-health.mjs https://example.com
const LIMIT_MS = 15_000;
const HELP = `usage: node scripts/check-health.mjs <base-url>
example: node scripts/check-health.mjs https://example.com`;
const args = process.argv.slice(2);
// Any position counts: "<base-url> --help" must print help, not send a request.
if (args.includes('--help') || args.includes('-h')) {
  console.log(HELP);
  process.exit(0);
}
const base = args[0];
if (!base) {
  console.error(HELP);
  process.exit(2);
}
const url = new URL('/api/healthz', base);
// One budget for the whole wait: response headers AND the body share this signal.
const signal = AbortSignal.timeout(LIMIT_MS);
let res;
let body;
let elapsedMs;
try {
  const started = performance.now();
  res = await fetch(url, { cache: 'no-store', signal });
  body = await res.json().catch((err) => {
    if (signal.aborted) throw err;
    return {};
  });
  elapsedMs = Math.round(performance.now() - started);
} catch (err) {
  if (!signal.aborted) throw err;
  console.error(`health check timed out: no complete response from ${url} within ${LIMIT_MS / 1000} s`);
  process.exit(1);
}
console.log(JSON.stringify({ status: res.status, body, elapsedMs, url: url.href }));
process.exit(res.ok && body.status === 'ok' ? 0 : 1);
