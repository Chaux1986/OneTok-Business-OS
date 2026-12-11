# Release Readiness Checklist

Practical checks before deploying OneTok Business OS.

## Environment / config

- Set strong secrets: `JWT_SECRET`, `ENCRYPTION_KEY` (do not use `.env.example` defaults).
- Set `NODE_ENV=production`.
- Configure `CORS_ORIGIN` to the real web origin(s) (comma-separated). Cookie auth requires the correct origin.
- Set `APP_URL` to the deployed web URL (used for invite/reset links).
- Configure SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`) for real email delivery.
- Review billing scheduler settings: `BILLING_RENEWAL_ENABLED`, `BILLING_RENEWAL_INTERVAL_MS`.

## Database

- Run migrations against the target database: `cd packages/db && bun run db:migrate`.
- Confirm `DATABASE_URL` points to the intended database.
- Back up the database before applying migrations in production.
- If using an existing dev database that predates the Drizzle migration journal, reconcile carefully (`db:push` is for dev sync; fresh environments should use migrations). CI validates migrations on a fresh PostgreSQL instance.
- Fresh-DB migration was verified locally after fixing `packages/db/drizzle/0002_dizzy_deathbird.sql` to use explicit `USING` casts/default handling for text-to-numeric asset columns.
- For pre-journal dev DBs with schema already present but an empty `drizzle.__drizzle_migrations` table, use `cd packages/db && bun run db:baseline` (dry run), then `bun run db:baseline -- --apply` on a disposable copy before trusting `db:migrate`. The baseline script only records journal rows; it does not run schema SQL.

## Build / verification gate

Run before release:

```sh
npm run lint
bun run typecheck
bun run build
cd apps/web && npm run test
cd apps/api && bun run test
```

## Runtime smoke (staging)

- Auth: register/login/refresh/logout, password reset, 2FA (if enabled).
- Accounting: create/post journal entry, period close/reporting sanity.
- Subscriptions/billing: create plan/subscription, generate invoice, record payment, run renewal path.
- Workflow: start run, approval decision, run completion/cancel path.
- Verify tenant isolation with two company accounts.

## Operations

- Serve API over HTTPS in production (refresh cookie is `Secure` in production).
- Confirm health endpoint (`GET /health`) is monitored.
- Capture API logs/alerts (Fastify logger output) in your platform logging/monitoring stack.
- Confirm DB backups/restore procedure before release (and test restore on a disposable DB).
- Confirm scheduler ownership:
  - In-process: set `BILLING_RENEWAL_ENABLED=true` on exactly one API instance.
  - External scheduler: set `BILLING_RENEWAL_ENABLED=false` and call `POST /api/billing-invoices/renewals/process` on your schedule (idempotent for already-renewed periods).
- If using Docker Compose, verify service healthchecks (`postgres`, `api`) are green after deploy.