#!/usr/bin/env node
// Operator check: calls the public health endpoint and exits non-zero when it is not healthy.
// Usage: node scripts/check-health.mjs https://example.com
const base = process.argv[2];
if (!base) {
  console.error('usage: node scripts/check-health.mjs <base-url>');
  process.exit(2);
}
const res = await fetch(new URL('/api/healthz', base), { cache: 'no-store' });
const body = await res.json().catch(() => ({}));
console.log(JSON.stringify({ status: res.status, body }));
process.exit(res.ok && body.status === 'ok' ? 0 : 1);
