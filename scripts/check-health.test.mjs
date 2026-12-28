// Run with: node --test scripts/check-health.test.mjs
// Spawns the real scripts/check-health.mjs against local 127.0.0.1 servers.
// No time limit of its own: against a script that never gives up, the timeout tests never finish.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

const SCRIPT = fileURLToPath(new URL('./check-health.mjs', import.meta.url));
const LIMIT_MS = 15_000;
// Elapsed time is measured from spawn, so it includes Node startup.
const STARTUP_ALLOWANCE_MS = 4_000;

async function startServer(t, handler) {
  const server = createServer(handler);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  return `http://127.0.0.1:${server.address().port}`;
}

async function runScript(...args) {
  const started = Date.now();
  const child = spawn(process.execPath, [SCRIPT, ...args]);
  let stdout = '';
  let stderr = '';
  child.stdout.setEncoding('utf8').on('data', (chunk) => (stdout += chunk));
  child.stderr.setEncoding('utf8').on('data', (chunk) => (stderr += chunk));
  const [code] = await once(child, 'close');
  return { code, stdout, stderr, elapsedMs: Date.now() - started };
}

function assertTimedOut(result, base) {
  assert.equal(result.code, 1);
  assert.equal(result.stdout, '');
  assert.equal(
    result.stderr,
    `health check timed out: no complete response from ${base}/api/healthz within 15 s\n`,
  );
  assert.ok(result.elapsedMs >= LIMIT_MS, `exited after ${result.elapsedMs} ms`);
  assert.ok(result.elapsedMs < LIMIT_MS + STARTUP_ALLOWANCE_MS, `exited after ${result.elapsedMs} ms`);
}

// elapsedMs varies per run: the rest of the line is compared byte-for-byte, elapsedMs is bounded
// by the spawn-measured time, which always contains the script's own fetch-to-body window.
function assertJsonLine(result, { status, body, url }) {
  const lines = result.stdout.split('\n');
  assert.equal(lines.length, 2, `stdout: ${JSON.stringify(result.stdout)}`);
  assert.equal(lines[1], '');
  const line = JSON.parse(lines[0]);
  assert.deepEqual(Object.keys(line), ['status', 'body', 'elapsedMs', 'url']);
  assert.ok(Number.isInteger(line.elapsedMs), `elapsedMs ${line.elapsedMs}`);
  assert.ok(line.elapsedMs >= 0, `elapsedMs ${line.elapsedMs}`);
  assert.ok(line.elapsedMs <= result.elapsedMs, `elapsedMs ${line.elapsedMs} > ${result.elapsedMs}`);
  assert.equal(result.stdout, `${JSON.stringify({ status, body, elapsedMs: line.elapsedMs, url })}\n`);
}

function json(status, body) {
  return (req, res) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
  };
}

describe('check-health: never-finishing servers', { concurrency: true }, () => {
  test('200 whose body keeps streaming and never ends: timeout line, exit 1', async (t) => {
    let interval;
    t.after(() => clearInterval(interval));
    const base = await startServer(t, (req, res) => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.write('{"status":"ok","pad":"');
      interval = setInterval(() => res.write('x'), 200);
    });
    assertTimedOut(await runScript(base), base);
  });

  test('server that never sends headers: timeout line, exit 1', async (t) => {
    const base = await startServer(t, () => {});
    assertTimedOut(await runScript(base), base);
  });

  test('headers after 10 s, then a body that never ends: one 15 s budget, not one per phase', async (t) => {
    let timer;
    let interval;
    t.after(() => {
      clearTimeout(timer);
      clearInterval(interval);
    });
    const base = await startServer(t, (req, res) => {
      timer = setTimeout(() => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.write('{"status":"ok","pad":"');
        interval = setInterval(() => res.write('x'), 200);
      }, 10_000);
    });
    assertTimedOut(await runScript(base), base);
  });
});

describe('check-health: completed responses', () => {
  test('healthy 200 {status: ok}: one JSON line, exit 0', async (t) => {
    const body = { status: 'ok', version: '0.1.0', uptimeSeconds: 7 };
    const base = await startServer(t, json(200, body));
    const result = await runScript(base);
    assert.equal(result.code, 0);
    assertJsonLine(result, { status: 200, body, url: `${base}/api/healthz` });
    assert.equal(result.stderr, '');
  });

  test('non-2xx with {status: ok}: one JSON line, exit 1', async (t) => {
    const body = { status: 'ok' };
    const base = await startServer(t, json(503, body));
    const result = await runScript(base);
    assert.equal(result.code, 1);
    assertJsonLine(result, { status: 503, body, url: `${base}/api/healthz` });
    assert.equal(result.stderr, '');
  });

  test('200 with a non-ok status: one JSON line, exit 1', async (t) => {
    const body = { status: 'degraded' };
    const base = await startServer(t, json(200, body));
    const result = await runScript(base);
    assert.equal(result.code, 1);
    assertJsonLine(result, { status: 200, body, url: `${base}/api/healthz` });
    assert.equal(result.stderr, '');
  });

  test('200 with a body that is not JSON: body {}, exit 1', async (t) => {
    const base = await startServer(t, (req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end('ok');
    });
    const result = await runScript(base);
    assert.equal(result.code, 1);
    assertJsonLine(result, { status: 200, body: {}, url: `${base}/api/healthz` });
    assert.equal(result.stderr, '');
  });

  test('requests GET /api/healthz', async (t) => {
    let seen;
    const base = await startServer(t, (req, res) => {
      seen = `${req.method} ${req.url}`;
      json(200, { status: 'ok' })(req, res);
    });
    const result = await runScript(base);
    assert.equal(result.code, 0);
    assert.equal(seen, 'GET /api/healthz');
  });
});

describe('check-health: help', () => {
  const HELP =
    'usage: node scripts/check-health.mjs <base-url>\n' +
    'example: node scripts/check-health.mjs https://example.com\n';

  function assertHelp(result) {
    assert.equal(result.code, 0);
    assert.equal(result.stdout, HELP);
    assert.equal(result.stderr, '');
  }

  for (const flag of ['--help', '-h']) {
    test(`${flag} alone: usage line then example line on stdout, exit 0`, async () => {
      assertHelp(await runScript(flag));
    });

    for (const [order, argsFor] of [
      ['after', (base) => [base, flag]],
      ['before', (base) => [flag, base]],
    ]) {
      test(`${flag} ${order} the address: help on stdout, exit 0, no request sent`, async (t) => {
        let requests = 0;
        const base = await startServer(t, (req, res) => {
          requests += 1;
          json(200, { status: 'ok' })(req, res);
        });
        assertHelp(await runScript(...argsFor(base)));
        assert.equal(requests, 0);
      });
    }
  }

  test('an argument that only starts with --help is not help: the address is still checked', async (t) => {
    const body = { status: 'ok' };
    const base = await startServer(t, json(200, body));
    const result = await runScript(base, '--helpful');
    assert.equal(result.code, 0);
    assertJsonLine(result, { status: 200, body, url: `${base}/api/healthz` });
    assert.equal(result.stderr, '');
  });
});

test('no argument: usage line then example line on stderr, exit 2', async () => {
  const result = await runScript();
  assert.equal(result.code, 2);
  assert.equal(result.stdout, '');
  assert.equal(
    result.stderr,
    'usage: node scripts/check-health.mjs <base-url>\n' +
      'example: node scripts/check-health.mjs https://example.com\n',
  );
});
