# Deploy Runbook (Docker Compose)

Practical deployment/runbook for the included `docker-compose.yml` setup (Postgres + API + Web).

## Before deploy

- Confirm CI is green on the commit you are deploying.
- Back up the target database before any migration/deploy.
- Ensure production secrets/config are set (do **not** use `.env.example` defaults):
  - `JWT_SECRET` (16+ chars, strong random)
  - `ENCRYPTION_KEY` (strong random)
  - `NODE_ENV=production`
  - `CORS_ORIGIN` (real web origin(s), comma-separated)
  - `APP_URL` (real web URL)
  - SMTP: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
- Serve the API/web behind HTTPS in production (refresh cookie is `Secure` in production).

## First deploy / update (Docker Compose)

From the repo root on the host:

```sh
# 1) Get the release commit
git fetch origin
git checkout master
git pull --ff-only origin master

# 2) Build and start/update services
docker compose up -d --build

# 3) Check containers/health
docker compose ps
```

Notes:
- `docker-compose.yml` includes healthchecks for `postgres` and `api`.
- The web app is exposed on port `8080`; API on `3000` (adjust via reverse proxy/ports for your environment).
- For real deployments, override default DB credentials/secrets via environment or a secure compose override (do not keep dev defaults).

## Database migration (required on schema changes)

Run migrations against the target DB before/with the app rollout (after backup):

```sh
cd packages/db
DATABASE_URL="postgresql://<user>:<pass>@<host>:<port>/<db>" bun run db:migrate
```

For the compose Postgres on the same host (example):

```sh
cd packages/db
DATABASE_URL="postgresql://onetok:onetok_dev@localhost:5433/onetok" bun run db:migrate
```

### Existing DB with schema but empty migration journal

If the DB already has schema but `drizzle.__drizzle_migrations` is empty (pre-journal dev DB), reconcile on a disposable copy first:

```sh
cd packages/db
DATABASE_URL="postgresql://..." bun run db:baseline          # dry run
DATABASE_URL="postgresql://..." bun run db:baseline -- --apply
DATABASE_URL="postgresql://..." bun run db:migrate
```

`db:baseline` only records migration journal rows; it does **not** run schema SQL.

## Smoke checks (post-deploy)

```sh
# API health
curl -fsS http://localhost:3000/health
```

Then verify in staging/prod (real DB):
- Auth: login/refresh/logout/password reset/2FA (if enabled)
- Accounting: create/post journal entry, period close/report sanity
- Billing: generate invoice, regenerate same period (idempotent), record payment, run renewal path
- Workflow: start run, approval decision, run completes/cancels as expected
- Tenant isolation: verify with two company accounts

## Billing renewal scheduler ownership

Pick one mode:

- **In-process (single API instance only):** `BILLING_RENEWAL_ENABLED=true`
- **External scheduler (recommended for multi-instance):** `BILLING_RENEWAL_ENABLED=false` and call:

```sh
curl -X POST https://<api-host>/api/billing-invoices/renewals/process \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json"
```

Run the external trigger from exactly one scheduler owner. The renewal/process path is designed to be safe to re-run (already-renewed periods are handled).

## Logs / monitoring

- API logs are Fastify logger output (stdout/stderr). Capture them in your platform logging stack.
- Monitor `GET /health`.
- Alert on API restarts/crash loops, DB connectivity failures, and renewal job failures.

## Backup / restore drill

Before production rollout:
- Take a full DB backup.
- Restore to a disposable DB and verify the app can start and migrations/journal are consistent.

Example (compose Postgres, local host):

```sh
# backup
docker exec onetok-db pg_dump -U onetok -d onetok > backup.sql

# restore to disposable DB (example)
docker exec -e PGPASSWORD=onetok_dev onetok-db psql -U onetok -d postgres -c "CREATE DATABASE onetok_restore_test;"
cat backup.sql | docker exec -i -e PGPASSWORD=onetok_dev onetok-db psql -U onetok -d onetok_restore_test
```

Run restore drills on a disposable DB only.

## Rollback

- App rollback: redeploy the previous known-good commit/image and restart services.
- DB rollback: prefer forward-fix migrations; if a bad deploy requires DB rollback, restore the pre-deploy backup to a controlled environment/maintenance window.
- After rollback, re-run health + smoke checks.