# OneTok Business OS

Enterprise ERP & Financial Operating System for Papua New Guinea.

## Technology Stack

- Bun
- TypeScript
- Turborepo
- Fastify
- React
- PostgreSQL
- Drizzle ORM
- Redis

## Repository Structure

```
├── apps/
│   ├── api/          Fastify modular monolith (26 domain modules, REST API)
│   └── web/          React single-page application (Vite)
├── packages/
│   ├── db/           Drizzle ORM schema (organized by domain) + client + migrations
│   └── shared/       Shared types and errors
├── scripts/          Local setup helpers (setup.bat / setup.sh)
├── docker-compose.yml  Local PostgreSQL (host port 5433)
├── turbo.json        Task orchestration (build / dev / typecheck / test / clean)
├── eslint.config.js  ESLint 9+ flat config
├── tsconfig.base.json
└── package.json      Bun workspaces (apps/*, packages/*)
```

## Getting Started

### 1. Setup

Windows: `scripts\setup.bat` · macOS/Linux: `scripts\setup.sh`

Or manually:

```sh
docker compose up -d          # PostgreSQL on localhost:5433
cp .env.example .env          # DATABASE_URL + JWT_SECRET
bun install
cd packages/db && bun run db:migrate && cd ../..
```

> If you are using an existing dev database that already has schema but an empty
> Drizzle migration journal, run `cd packages/db && bun run db:baseline` (dry run)
> then `bun run db:baseline -- --apply` before relying on `db:migrate`.

### 2. Run

```sh
bun run dev                   # API (http://localhost:3000) + web (http://localhost:5173)
```

### 3. Verify

```sh
npm run lint                  # ESLint
bun run typecheck             # tsc --noEmit across all workspaces
bun run build                 # production builds
cd apps/web && npm run test   # vitest
```

## Database

Local PostgreSQL runs in Docker on host port **5433** (container port 5432).
Credentials: `onetok` / `onetok_dev` / database `onetok`.

See [docs/database.md](docs/database.md) for schema conventions, integrity
rules, the migration workflow, `pg_hba.conf` authentication, and testing.

## Auth & Access

See [docs/auth.md](docs/auth.md) for the token model, session lifecycle,
login lockout, 2FA, rate limits, authorization, and security hardening notes.

## Accounting

See [docs/accounting.md](docs/accounting.md) for the journal entry lifecycle,
posting engine, account balances, period closing, and audit findings and fixes.

## Finance

See [docs/finance.md](docs/finance.md) for fixed-asset depreciation, exchange
rates, tax returns, compliance record immutability, and tenant isolation
fixes.

## Sales

See [docs/sales.md](docs/sales.md) for document status transitions, decimal
money handling, receipt payment write-back, update-DTO whitelists, tenant
isolation, and audit findings and fixes.

## Purchasing

See [docs/purchasing.md](docs/purchasing.md) for bill/PO/PR/GRN/RFQ status
transitions, decimal money handling, supplier-payment write-back, update-DTO
whitelists, tenant isolation, and audit findings and fixes.

## Inventory

See [docs/inventory.md](docs/inventory.md) for stock adjustment semantics,
atomic transfers, stock-count branch handling, update-DTO whitelists, tenant
isolation, and audit findings and fixes.

## Banking

See [docs/banking.md](docs/banking.md) for bank accounts, transactions,
transfers, statements, rules, petty cash, payment schedules, EFT payments,
cashbook, and reconciliation behavior — decimal money handling, update-DTO
whitelists, atomic balance updates, and tenant isolation.

## Subscriptions & Billing

See [docs/subscriptions.md](docs/subscriptions.md) for plans/subscriptions,
invoice generation, payments, plan changes/proration, renewals, GL posting,
and the renewal scheduler.

## Workflow

See [docs/workflow.md](docs/workflow.md) for workflow definitions, steps,
transitions, runs, approvals, condition evaluation, and execution behavior.

## Release Readiness

See [docs/release-readiness.md](docs/release-readiness.md) for the pre-deploy
config, migration, verification, smoke, and operations checklist.

## Deploy Runbook

See [docs/deploy-runbook.md](docs/deploy-runbook.md) for a Docker Compose
deploy/migration/backup/smoke/rollback runbook.

## Status

Under active development.
