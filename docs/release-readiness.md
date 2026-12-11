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
- **Known blocker (local verification, Dec 2026):** fresh-DB migration can fail in `0002_dizzy_deathbird.sql` when altering `asset_categories.useful_life_months` to numeric without `USING` (`column "useful_life_months" cannot be cast automatically to type numeric`). Fix/migration-baseline reconciliation is required before trusting production migrations.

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
- Confirm DB backups/restore procedure.
- Confirm scheduler ownership (in-process renewal scheduler vs external trigger to `POST /api/billing-invoices/renewals/process`).