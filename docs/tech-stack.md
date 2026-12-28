# Tech Stack

_A field marked **Repos:** applies only to those repositories; a field without the line is project-wide._

## Frontend

### Selection

**Repos:** dolmus-takip

Next.js 16.3.5 (App Router, standalone output) + React 19.3.0 + TypeScript 5.9.3, Tailwind CSS 4.3.3 (via @tailwindcss/postcss), self-hosted Atkinson Hyperlegible Next variable font (next/font/local) with a system-font fallback

_One TypeScript project for phone UI and server keeps a single codebase and deploy unit (familiarity/hiring: React/TS mainstream; lock-in: self-hosted through output: 'standalone' in next.config.ts, Vercel not required). Versions are exact pins in package.json; package-lock.json shows react 19.3.0 inside the react peer range of next 16.3.5 (^18.2.0 || ^19.0.0) and typescript 5.9.3 inside the typescript-eslint 8.70.0 peer range (>=4.8.4 <6.1.0), the constraint the earlier doc names for the TypeScript pin. Tailwind 4 runs without a tailwind.config file: postcss.config.mjs loads @tailwindcss/postcss and src/app/globals.css starts with @import "tailwindcss"; design-system tokens and ds-* component classes live in globals.css (commit f67d1d8). Font: src/app/layout.tsx loads src/app/fonts/AtkinsonHyperlegibleNext-Variable.woff2 (48 276 bytes, weight 200–800, display swap, SIL OFL 1.1 licence in src/app/fonts/OFL.txt) as --font-atkinson, served same-origin under the CSP font-src 'self' built in src/proxy.ts; the --font-body stack in globals.css falls back to system-ui, -apple-system, "Segoe UI", sans-serif._

### Candidates

**Repos:** dolmus-takip

| Candidate | Familiarity | Community | Maturity | Cost | Lock-in | Perf | Hiring | Total |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Next.js + React + TypeScript (chosen) | not scored | not scored | not scored | self-hosted, no license | low (self-host) | to be measured | not scored | not scored |
| Django server-rendered HTML | not scored | not scored | not scored | self-hosted, no license | low | not measured | not scored | not scored |

_Qualitative comparison against the 7 criteria only: experience, market and measurement data for 1–5 scores were missing, so no scores were invented._

### Rejected notes

**Repos:** dolmus-takip

- Django server-rendered HTML — not chosen for v1; a single TypeScript project for UI + server was preferred
- Heavy UI kit / third-party web font services — not required; Tailwind + one self-hosted variable font (Atkinson Hyperlegible Next, ~48 KB woff2 via next/font/local, same origin) keep the phone UI light

_Kept so the settled debate is not reopened._

## Backend

### Selection

**Repos:** dolmus-takip

Node.js 24 LTS + Next.js Route Handlers (/api/v1) calling server-only use cases; zod 4.6.5 validation

_Single Node process serves pages and API (standalone server.js started by systemd). Route handlers under src/app/api/v1 take the Web Request and return a Response (the health probes use NextResponse.json) and call src/server/usecases directly, with no HTTP loop; zod schemas sit in src/server/auth/scope.ts (scopeSafeObject) and the use-case inputs. src/instrumentation.ts register() (nodejs runtime only) stops start-up when migrations are pending, starts the runtime-metrics sampler and resolves the trusted APP_ORIGIN. engines node >=24 and .nvmrc 24; the CI workflows read .nvmrc through setup-node. Cost: runs on the project's own machine; Vercel not required._

### Candidates

**Repos:** dolmus-takip

| Candidate | Familiarity | Community | Maturity | Cost | Lock-in | Perf | Hiring | Total |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Node.js 24 LTS on Next.js (chosen) | not scored | not scored | LTS | own machine | low | to be measured | not scored | not scored |
| Django full-stack | not scored | not scored | not scored | own machine | low | not measured | not scored | not scored |
| Supabase | not scored | not scored | not scored | hosted service | high | not measured | not scored | not scored |

_Qualitative only; numeric scores intentionally not invented._

### Rejected notes

**Repos:** dolmus-takip

- Django — not chosen for v1; UI and backend kept in one TypeScript project
- Supabase — rejected by the product owner
- Microservices / separate back-office app — not built; back office uses the same use cases

_No microservices and no duplicated business rules for the back office._

## Database

### Selection

**Repos:** dolmus-takip

SQLite 3.53.4 (embedded in better-sqlite3 13.0.3) + Drizzle ORM 0.45.2 + Drizzle Kit 0.31.10 migrations

_Fewest services for ≤500 total users; relational reports and transactions. src/server/data/db.ts sets foreign_keys=ON, journal_mode=WAL, synchronous=FULL and busy_timeout 2000 ms, and refuses a connection whose SELECT sqlite_version() is older than MINIMUM_SQLITE_VERSION 3.51.3 (WAL-reset fix). 3.53.4 is the version the db.ts comments record as measured with SELECT sqlite_version() on better-sqlite3 13.0.3 (K9); not re-measured here because node_modules is absent. Write transactions go through withImmediateTransaction (BEGIN IMMEDIATE). Schema in src/server/data/schema.ts; drizzle.config.ts (dialect sqlite) generates the SQL migrations in drizzle/ (5 files, 0000–0004). Exit path to PostgreSQL is documented, not automatic._

### Candidates

**Repos:** dolmus-takip

| Candidate | Familiarity | Community | Maturity | Cost | Lock-in | Perf | Hiring | Total |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SQLite + Drizzle + better-sqlite3 (chosen) | not scored | not scored | mature | no extra service | medium (migration to PG is manual) | single writer; load test pending | not scored | not scored |
| PostgreSQL (same machine) | not scored | not scored | mature | extra service + RAM | low | strong for concurrent writes | not scored | not scored |
| MySQL | not scored | not scored | mature | extra service | low | not compared | not scored | not scored |
| DynamoDB / MongoDB | not scored | not scored | mature | per-request billing (DynamoDB) | high | access patterns must be pre-designed | not scored | not scored |
| Prisma (ORM alternative) | not scored | not scored | mature | free | medium | not compared | not scored | not scored |

_Qualitative comparison; numeric scores intentionally not invented._

### Rejected notes

**Repos:** dolmus-takip

- PostgreSQL — not chosen for v1; upgrade path if sustained write waits or multiple app servers are needed
- MySQL — not chosen; no detailed comparison done
- DynamoDB / MongoDB — SQL is more direct for this relational model and reports
- Prisma — not chosen; Drizzle picked for explicit SQL/schema control in a small data-access module

_Re-evaluation triggers are recorded in ADR-001._

## Auth / Identity

### Selection

**Repos:** dolmus-takip

In-house revocable server sessions stored in SQLite; argon2 0.45.1 (Argon2id m=19456, t=2, p=1); HttpOnly SameSite=Lax cookie

_Vehicle login = plate + owner or driver password; the role comes from which credential hash matches (src/server/usecases/auth/vehicle-login.ts). Staff use personal platform_users accounts with role admin or support (src/server/usecases/auth/platform-login.ts). src/server/auth/session.ts: 32 random bytes sent as base64url, only the SHA-256 hex stored (sessions.token_hash, unique); lifetimes vehicle 30 days absolute / 7 days idle, staff 12 h / 30 min idle; CSRF token derived from the session token with SHA-256. src/server/auth/cookie.ts: cookie dolmus_session, HttpOnly, SameSite=Lax, Path=/, no Domain, Max-Age = remaining absolute lifetime, Secure when APP_ORIGIN is https. Argon2id parameters are defined in src/server/auth/vehicle-password.ts and reused for platform-user passwords (create-platform-user, reset-platform-user-password) and in scripts/platform-admin.ts. No custom crypto; library primitives only._

### Candidates

**Repos:** dolmus-takip

| Candidate | Familiarity | Community | Maturity | Cost | Lock-in | Perf | Hiring | Total |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Database-backed server sessions (chosen) | not scored | Next.js guide | mature pattern | free | none | one DB read per request | not scored | not scored |
| External auth provider | not scored | not scored | mature | service fee | high | n/a | not scored | not scored |
| JWT sessions | not scored | not scored | mature | free | low | stateless | not scored | not scored |

_Revocation on password reset / deactivation is a hard requirement, which favours server-side sessions._

### Rejected notes

**Repos:** dolmus-takip

- External auth provider — not added
- OTP / national ID — not added (ADR-003)
- Public self-signup — not added; staff creates accounts
- Email password recovery — not added; reset via back office
- JWT sessions — not chosen; server sessions are revocable

_Server sessions are revocable. OTP, national ID, external auth provider and public signup are excluded in ADR-003; there are no email tokens, so a password is reset only through the back office or the server CLI (scripts/platform-admin.ts reset-admin-password)._

## Infrastructure / Deployment

### Selection

**Repos:** dolmus-takip

Single AWS Lightsail (Frankfurt, Linux, 2 vCPU / 2 GB RAM / 60 GB SSD / IPv4 / 3 TB, 12 USD/month), Ubuntu LTS, Caddy reverse proxy + HTTPS, systemd, Next.js standalone output on 127.0.0.1:3000; releases delivered over SSH to a forced-command receiver

_Cost-first single machine (ADR-001); no HA claim. Next listens on 127.0.0.1:3000 only; Caddy exposes 80/443. Capacity is not guaranteed: the 100-user load scenarios (scripts/load-seed.ts, scripts/load-run.ts, default --users 100) are driven from a machine other than the one under test, and no load result is committed in the repo. deploy/caddy/Caddyfile: site address {$DOLMUS_DOMAIN} (automatic certificate + HTTP→HTTPS); handle order is /api/v1/health and /api/v1/health/* answered 404 to the outside, then a maintenance gate (503 + Retry-After 120 while /var/lib/dolmus-takip/maintenance exists), then the final handle with a 1 MB request-body cap and reverse_proxy to 127.0.0.1:3000 only. deploy/systemd/dolmus-takip.service: User dolmus-takip, WorkingDirectory /opt/dolmus-takip/current, HOSTNAME=127.0.0.1 PORT=3000, APP_ORIGIN=https://${DOLMUS_DOMAIN}, ProtectSystem=strict with only /var/lib/dolmus-takip/data writable, restart limit 3 per 900 s, AssertPathExists=! on the health recovery lock; the Caddy drop-in reads the same /etc/dolmus-takip/domain.env. Delivery: a dedicated deploy user whose authorized_keys entry forces 'sudo -n /usr/local/sbin/dolmus-deploy-receive' (deploy/ci/dolmus-deploy-receive; the sudo rule deploy/ci/sudoers-dolmus-deploy allows only that script); per commit 4b18c4e SSH port 22 was opened to the internet for the GitHub runners with password login disabled. The Caddyfile, the systemd units, the journald drop-in and the health scripts carry the header 'HAZIRLANDI, gerçek sunucuda DENENMEDİ' (asserted by tests/unit/deploy-config.test.ts), while the deploy/ci files carry no such header and commits 4b18c4e and cd5ba6b record the automatic deploy as tried on a real server. First provisioning (instance, static IP, public ports 22/80/443, DNS A record before Caddy starts, Node 24, Caddy, db-init, create-first-admin with the password on stdin) is a manual install; the repo runs no AWS command._

### Candidates

**Repos:** dolmus-takip

| Candidate | Familiarity | Community | Maturity | Cost | Lock-in | Perf | Hiring | Total |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A: Lightsail 2 vCPU / 2 GB / 60 GB + SQLite (chosen) | not scored | not scored | n/a | 12 USD/month | low | to be load-tested | not scored | not scored |
| B: Lightsail 2 vCPU / 4 GB / 80 GB + SQLite | not scored | not scored | n/a | 24 USD/month | low | more RAM; same single writer | not scored | not scored |
| C: Lightsail 4 GB + PostgreSQL on same machine | not scored | not scored | n/a | 24 USD/month | low | better concurrent writes | not scored | not scored |
| Caddy (chosen web server) | not scored | not scored | mature | free | low | n/a | not scored | not scored |
| Nginx | not scored | not scored | mature | free | low | n/a | not scored | not scored |
| Apache | not scored | not scored | mature | free | low | n/a | not scored | not scored |

_Prices from 2026-09-15 Linux/IPv4 packages; snapshots, tax, domain and overage excluded. Table is not a measured capacity comparison._

### Rejected notes

**Repos:** dolmus-takip

- Docker / Compose — removed to reduce complexity; native systemd services
- Plan B (4 GB) — conditional upgrade on memory pressure only
- Plan C (PostgreSQL) — conditional on sustained write waits or multi-server need
- Nginx / Apache — not chosen; Caddy has built-in certificate management and simpler config
- Building on the production machine — not done; 2 GB may not fit a Next.js build

_Re-evaluation triggers recorded in ADR-001._

### Production account and domain

**Repos:** dolmus-takip

Closed: the host that receives the automatic deploy from main is the production environment; the product owner supplies the AWS account, region and domain in use, the documentation is updated from that answer, and the live address is recorded in one place

_Closed by the product owner's answer in the Blueprint tab, replacing the earlier "not decided yet" record. The one place for the live address is DOLMUS_DOMAIN in /etc/dolmus-takip/domain.env: Caddy reads it through deploy/systemd/caddy.service.d/override.conf for its {$DOLMUS_DOMAIN} site, deploy/systemd/dolmus-takip.service derives APP_ORIGIN=https://${DOLMUS_DOMAIN} from it (APP_ORIGIN must equal the real public https origin), and deploy/ci/dolmus-deploy-receive sources it to require https://${DOLMUS_DOMAIN}/giris to answer 200 after release-apply deploy. Production delivery is .github/workflows/deploy.yml (workflow_run of CI, concurrency group deploy-production, secrets DEPLOY_HOST, DEPLOY_SSH_KEY and DEPLOY_KNOWN_HOSTS); commit 4b18c4e records the receiver set-up on that host and commit cd5ba6b the first automatic deploy (c6c3bd4 replacing d364676). The account, region and domain names are not in the repo (deploy/env/domain.env.example holds only the placeholder dolmus-takip.ornek-alan-adi.com) and have not been supplied yet; they are added to this field when the product owner provides them. The Frankfurt location in the Selection field comes from the committed tech-stack and is not changed by this answer._

## Storage / Object Store

### Selection

**Repos:** dolmus-takip

No object store. Persistent local disk (/var/lib/dolmus-takip/data/app.sqlite) + daily Lightsail automatic snapshot at 00:00 UTC (03:00 Europe/Istanbul), keep last 7; nightly verified SQLite Backup API copy + manifest in /var/lib/dolmus-takip/backup-ready (newest 2 verified copies kept) captured by the snapshot

_Backup copy prepared at 02:30 Europe/Istanbul, verified and published before 02:55; snapshot targeted 03:00. Snapshot retention ≠ 5-year record retention. Manual snapshot before deleting the instance. Implemented as scripts/db-backup.ts (run | status): better-sqlite3 backup into a dot-prefixed temp file, copy switched to journal_mode=DELETE so the published file needs no -wal/-shm, then verified on its own read-only connection (scripts/lib/copy-verification.ts: integrity_check, foreign_key_check, all migrations applied, share/remainder recomputed per work entry with calculateWorkEntryAmounts, row counts, cent totals as text) with the sha256 unchanged across verification. A copy is rejected when a guarded table (GUARDED_TABLES: work_entries, work_entry_revisions, cash_confirmations, admin_audit) has fewer rows than the previous manifest, or when publishing would fall in 02:55–04:00 Europe/Istanbul (the snapshot window; no copy is ever changed there). Publish order: copy fsync → rename → manifest fsync → rename → dir fsync; retention (KEEP_VERIFIED_COPIES = 2) runs only after a successful publish. Each manifest records release_id (basename of realpath(cwd), the release directory the copy belongs to), schema migration hash, last committed records, row counts and totals. Scheduled by dolmus-takip-backup.timer (OnCalendar 02:30 Europe/Istanbul, Persistent=false: a missed run is not caught up) → dolmus-takip-backup.service (oneshot as dolmus-takip, behind flock -w 600 on /var/lib/dolmus-takip/ops.lock, the same lock scripts/release-apply.ts takes; writable paths only data/ and backup-ready/). The Lightsail snapshot time (00:00 UTC) and retention are account settings outside the repo; no test asserts them._

### Candidates

**Repos:** dolmus-takip

| Candidate | Familiarity | Community | Maturity | Cost | Lock-in | Perf | Hiring | Total |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Daily Lightsail snapshot, last 7 (chosen) | not scored | not scored | managed | 0.05 USD/GB-month | medium (Lightsail) | n/a | not scored | not scored |
| S3 copies | not scored | not scored | managed | extra service | medium | n/a | not scored | not scored |
| Hourly backups | not scored | not scored | n/a | extra cost | n/a | smaller loss window | not scored | not scored |

_Owner accepted the daily loss window (approval 2026-09-15)._

### Rejected notes

**Repos:** dolmus-takip

- S3 — not set up; no new object store
- Hourly backups — not set up; daily loss window accepted
- Raw copy of the live DB file — not a valid backup; SQLite Backup API is used

_The SQLite Backup API is the only valid way to copy the live database._

## Queue / Async Messaging

### Selection

**Repos:** dolmus-takip

None (no external queue, no Redis); in-process bounded Argon2 hash queue (4 concurrent / 100 waiting / 10 s, overflow → 429)

_No async messaging need in the product. The in-process hash queue (src/server/auth/hash-queue.ts: HASH_QUEUE_MAX_CONCURRENT 4, HASH_QUEUE_MAX_PENDING 100, HASH_QUEUE_MAX_WAIT_MS 10 000) protects the 2 GB machine from login bursts; overflow is turned into 429 HASH_QUEUE_FULL. Login rate limits are likewise in-process Maps with no Redis or external store (src/server/auth/rate-limit.ts)._

### Candidates

**Repos:** dolmus-takip

| Candidate | Familiarity | Community | Maturity | Cost | Lock-in | Perf | Hiring | Total |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| No external queue (chosen) | n/a | n/a | n/a | free | none | n/a | n/a | not scored |
| Redis / external queue | not scored | not scored | mature | extra service + RAM | low | n/a | not scored | not scored |

_SQLite write waits are explicitly not treated as a messaging need._

### Rejected notes

**Repos:** dolmus-takip

- Redis / external queue — not needed by the current PRD; not a permanent ban

_Not needed by the current product scope._

## Observability

### Selection

**Repos:** dolmus-takip

journald (persistent, capped at 200 MB) + structured app logs carrying request_id, incl. one line per 429 RATE_LIMITED / HASH_QUEUE_FULL; Caddy access and error logs as filtered JSON in journald; Lightsail CPU/network metrics; local health task run by a systemd timer every 30 s probing /api/v1/health/live and /api/v1/health/ready and logging RAM, disk and WAL size and restarting a frozen app within a restart budget; nightly backup job writes one logfmt line per step to journald ('dolmus-backup event=backup_start|backup_published|backup_retention|backup_failed', failure carries reason=...) with no alert; in-process runtime metrics sampler writes one numeric logfmt line every 60 s to journald ('dolmus-runtime event=runtime_metrics': event-loop delay p50/p99/max, RSS/heap, CPU, write-transaction count/p99/max/lock failures, Argon2 queue verifications/max pending/longest wait) with no alert; operator-run manual check 'npm run health:check -- <base-url>' against the public GET /api/healthz (not scheduled, no alert)

_Disk warn 80% / critical 90% (diskLevel in deploy/health/health-decision.mts; logged with warn/err journald priority); log cap SystemMaxUse=200M with Storage=persistent (deploy/journald/dolmus-takip.conf). Health task: deploy/health/health-check.mts, run by dolmus-takip-health.timer (OnBootSec=60s, OnUnitActiveSec=30s) as a oneshot root unit behind flock -n; probes both endpoints on 127.0.0.1:3000 with a 3 s timeout and writes logfmt lines 'dolmus-health event=metrics|probe|decision ...' (mem_available_pct, disk_used_pct, disk_level, wal_bytes, live_ms, ready_ms), plus corrective_restart / recovery_lock_written events; it sends no alert. It restarts the app (systemctl restart dolmus-takip) after 3 consecutive live failures, at most 2 restarts per 15 min after a 90 s start grace, never while the maintenance marker exists, and writes /var/lib/dolmus-takip/health/recovery.lock when the budget is exhausted or a start limit is hit; dolmus-takip.service then refuses to start (AssertPathExists=!). F13 counters: logThrottled (src/server/auth/throttle-log.ts) writes '[<scope>] RATE_LIMITED|HASH_QUEUE_FULL (request_id=...)', plus hash_active / hash_pending / hash_longest_wait_ms on HASH_QUEUE_FULL, from vehicle-login, platform-login and admin mutation errors; plate, IP, username and password are never written. Caddy: a site access log and a global named log including http.log.error, both 'format filter' JSON to stdout (journald), deleting request/response headers and the q/cursor query values, masking remote_ip/client_ip to /16 (IPv4) and /32 (IPv6), deleting remote_port. Secrets/hashes/tokens never logged. The Caddyfile, systemd units, journald drop-in and health scripts carry the 'prepared, not tried on a real server' header (tests/unit/deploy-config.test.ts). Nightly backup: scripts/db-backup.ts logs via formatLogLine (scripts/lib/backup-schedule.ts, same logfmt shape as the health task, <6>/<4>/<3> priority prefix, values reduced to a safe character set, 120 chars max); every non-published outcome exits non-zero with a single backup_failed line naming the reason (e.g. protected_window, deadline_passed, row_count_drop, integrity_check_failed, entry_amount_mismatch); 'status' logs backup_copy / backup_status and exits 1 when no verified copy exists or a hash does not match. Runtime metrics: src/server/observability/runtime-metrics.ts startRuntimeMetrics(), called from src/instrumentation.ts register() (nodejs runtime only), starts at most one unref'd 60 s timer per process (state on globalThis); line '<6>dolmus-runtime event=runtime_metrics ts=<UTC ISO> interval_ms el_p50_ms el_p99_ms el_max_ms rss_bytes heap_used_bytes heap_total_bytes cpu_user_ms cpu_system_ms tx_count tx_p99_ms tx_max_ms tx_lock_failures hash_verifications hash_max_pending hash_longest_wait_ms', fixed keys and numbers only; it neither queries the DB nor calls the health endpoints. Counters are in-memory read-and-reset snapshots: takeWriteTransactionStats (src/server/data/db.ts: outer withImmediateTransaction calls only, duration incl. busy_timeout wait, SQLITE_BUSY/SQLITE_LOCKED counted as lock failures, reservoir of 10 000 samples for a nearest-rank p99) and takeHashQueueIntervalStats (src/server/auth/hash-queue.ts). A sampling error writes '<3>dolmus-runtime event=runtime_metrics_failed ts=<UTC ISO> error=<error name>' and the next tick retries. Operator check: scripts/check-health.mjs (package.json script health:check) takes the base URL as its first argument (missing → usage message on stderr, exit 2); --help or -h, before or after the address (user-approved), prints the same usage message on stdout and exits 0 without sending a request; otherwise it fetches <base-url>/api/healthz with no-store, prints one JSON line { status, body, elapsedMs, url } for a completed response (elapsedMs = whole milliseconds from the request start until the body is read; informational, it does not affect the exit code) and exits 0 only on an HTTP 2xx whose body.status is 'ok', otherwise 1. Nothing in the repo schedules it, so the decision in the field Alert channel and external health check is unchanged. /api/healthz neither touches the DB nor reads the session, so a passing check shows only that the app answers through Caddy, not that the DB is ready (GET /api/v1/health/ready stays internal)._

### Rejected notes

**Repos:** dolmus-takip

- Paid observability service — not chosen
- systemd WatchdogSec alone — not used; an independent timer detects event-loop freezes
- External health check + team alert channel — not set up for now (product owner decision 2026-09-21)

_An independent timer detects event-loop freezes; the last item is the product owner's decision of 2026-09-21 on alerting._

### Alert channel and external health check

**Repos:** dolmus-takip

None for now — no external health check and no team alert channel; only the local 30 s systemd health timer

_Product owner answer: not needed for now. The local timer stops together with the machine, so a full machine outage is not detected automatically. The /api/v1/health endpoints stay closed to the outside: deploy/caddy/Caddyfile (matcher @health on /api/v1/health and /api/v1/health/*) answers 404 to every external request before the maintenance gate and reverse_proxy, asserted by tests/unit/deploy-config.test.ts. The public GET /api/healthz (status, version and process uptime only; see the field API Endpoint List) is a separate path outside that block and sets up no external monitor; this decision is unchanged (task requirement). If an external probe is added later (e.g. on /api/v1/health/live), that Caddy block must change as well; the application code itself does not._

## CI/CD

### Selection

**Repos:** dolmus-takip

GitHub Actions: ci.yml (push + pull_request, ubuntu-24.04), release.yml (workflow_dispatch, artifact only), release-check.yml (workflow_dispatch and every pushed v* tag, quality gate only, no artifact or deploy) and deploy.yml (after a green CI run of a push to main: installs that run's release artifact over SSH through the host's forced-command receiver, then notifies DIJJI); versioned releases under /opt/dolmus-takip/releases/<id> with systemd

_Step list single-sourced in scripts/ci-steps.json (quality-gate [typecheck → lint → test:unit → test:integration → test:release-ops, defined only in scripts/lib/quality-gate.ts QUALITY_GATE_STEPS] → test:release → test:e2e → release:build → release:verify), run in order by npm run ci:local; tests/unit/ci-workflows.test.ts asserts that ci.yml and release.yml follow the same order and that quality-gate is the first step. A passing gate on a clean tree writes .quality-gate/<tree>.json, which release:build reuses instead of re-running the gate for the same tree. ci.yml and release.yml: permissions contents: read, no secrets, release artifact retention 14/30 days. deploy.yml (user decision 2026-09-26, commit 4b18c4e): trigger workflow_run of CI, completed, branch main, only when the run succeeded and was a push; installs only the current tip of origin/main; downloads release-<sha> from that run (no rebuild); concurrency group deploy-production without cancel-in-progress; 20 min timeout; permissions contents/actions read; secrets DEPLOY_HOST, DEPLOY_SSH_KEY, DEPLOY_KNOWN_HOSTS, DIJJI_DEPLOY_KEY; StrictHostKeyChecking=yes. The receiver takes a flock, caps the stream at 200 MB, checks the archive name, manifest commit, platform/arch and sha256, does nothing when the same release is already current, runs release-apply deploy, requires https://$DOLMUS_DOMAIN/giris to answer 200 and runs cleanup; mark-verified is deliberately not run (commit cd5ba6b) so the previous release and its pre-migration copy stay available for rollback until the next deploy. On success scripts/notify-dijji-deploy.sh reports every first-parent commit between the previous and the new release; on a failed install step it reports only the new commit. Open risk recorded with the decision (commit 4b18c4e): there is a single stage, so DIJJI's end-to-end checks run after the change is live; a staging stage is to be added before real users. Observed risk: scripts/release-build.ts names the archive with 'git rev-parse --short HEAD', while the receiver accepts exactly 7 hex characters; a longer abbreviation would fail the deploy with bad_archive_name._

### Rejected notes

**Repos:** dolmus-takip

- Manual release after every merge — replaced on 2026-09-26 by automatic deploy on a green main CI run; every deploy had to wait for a person
- Rebuilding in the deploy job — not done; the deploy installs the exact artifact CI built and verified
- Docker / Compose packaging — not used
- Copying macOS node_modules to the server — forbidden; native modules built for target Linux

_Kept so the settled debate is not reopened; the first item records the decision that superseded the earlier 'no automatic production deploy' choice._

## Email / Notification

### Selection

**Repos:** dolmus-takip

None — no customer email/SMS service in v1

_No notification need in the MVP; password reset is done by staff in the back office._

### Rejected notes

**Repos:** dolmus-takip

- Customer email/SMS service — not added in v1
- Automatic password messages — not sent; reset screen states no message is sent

_The reset screens state that no message is sent._

### Password delivery to customers

**Repos:** dolmus-takip

Manual handover by platform staff over WhatsApp, outside the app; no WhatsApp integration, the app sends no message

_Product owner answer (F14). No new service or API: staff copy the password they set in the back office and send it themselves. The vehicle reset success text (src/app/yonetim/araclar/[id]/password-reset-section.tsx) tells staff to pass the new password to the customer over WhatsApp themselves; the team-account texts in src/lib/messages.ts say to hand it over personally; both state that the app sends no message._

## Summary (TL;DR)

### Stack summary

**Repos:** dolmus-takip

| Layer | Selection | Version | Monthly cost | Repo |
| --- | --- | --- | --- | --- |
| Frontend | Next.js (App Router) + React + TypeScript + Tailwind CSS + Atkinson Hyperlegible Next (self-hosted) | 16.3.5 / 19.3.0 / 5.9.3 / 4.3.3 | 0 | dolmus-takip |
| Backend | Node.js on Next.js route handlers, zod | Node 24 LTS / zod 4.6.5 | 0 | dolmus-takip |
| Database | SQLite + Drizzle ORM + better-sqlite3 + Drizzle Kit | SQLite 3.53.4 / 0.45.2 / 13.0.3 / 0.31.10 | 0 (on the VM) | dolmus-takip |
| Auth / Identity | Revocable SQLite server sessions, Argon2id | argon2 0.45.1 | 0 | dolmus-takip |
| Infrastructure / Deployment | Single AWS Lightsail Frankfurt, Ubuntu LTS, Caddy, systemd, Next.js standalone on 127.0.0.1:3000 | 2 vCPU / 2 GB / 60 GB | 12 USD | dolmus-takip |
| Storage / Object Store | No object store; local disk + nightly verified SQLite copy (keep 2) + daily Lightsail snapshot (keep 7) | n/a | 0.05 USD/GB-month (billed volume) | dolmus-takip |
| Queue / Async Messaging | None (in-process Argon2 hash queue only) | n/a | 0 | dolmus-takip |
| Observability | journald (app, Caddy, health task, backup job, runtime metrics), Lightsail CPU/network, local 30 s health timer; no alerting | n/a | 0 | dolmus-takip |
| CI/CD | GitHub Actions; automatic SSH deploy after a green main CI run | ubuntu-24.04 runners | within Actions quota | dolmus-takip |
| Email / Notification | None (passwords handed over manually by staff) | n/a | 0 | dolmus-takip |

_Running total ≈ 12 USD/month + snapshot storage; taxes, domain and transfer overage excluded._
