# Database Module (`packages/db`)

The database layer is the foundation of OneTok Ledger. It defines the complete
PostgreSQL schema with Drizzle ORM, organized by domain under `src/schema/`.

## Conventions

- **Primary keys**: every table uses `id uuid defaultRandom() primary key`.
- **Multi-tenancy**: business tables carry `company_id uuid not null` with an
  `ON DELETE CASCADE` foreign key to `companies(id)`. Cross-tenant access is
  blocked at the schema level and must be enforced at the service layer too.
- **Money**: monetary columns use `decimal(19, 4)`, never `integer`/`double`.
  Stored as strings to avoid floating-point drift.
- **Foreign keys**: every `company_id` references `companies`. Child rows use
  `ON DELETE CASCADE`; optional audit references (`created_by`, `requested_by`,
  …) use `ON DELETE SET NULL` and are **nullable** — a NOT NULL column must
  never be governed by a `SET NULL` rule (deleting the referenced user would
  violate the constraint).
- **Uniqueness**: `users.email` is globally unique (login is email-based).
  `branches(company_id, code)`, `roles(company_id, name)`,
  `accounts(company_id, code)`, `journal_entries(company_id, number)` are
  unique within a tenant.
- **Lookup indexes**: every `company_id` and every foreign key column has a
  supporting index (cascade deletes and tenant filters need them).
- **Audit fields**: `created_at`/`updated_at` on mutable tables; `posted_by`,
  `voided_by`, `last_used_at` where the domain needs them.

## Integrity rules (enforced by tests)

`src/__tests__/schema-integrity.test.ts` asserts at the schema level:

1. No duplicate table names across domain modules.
2. Every table has a primary key.
3. No NOT NULL column is referenced by an `ON DELETE SET NULL` foreign key.
4. `users.email` is unique.
5. Tenant-owned tables reference `companies` via `company_id`.
6. Every foreign key references a table that exists in the schema.
7. Money columns are never stored as integers.

`src/__tests__/schema-db.test.ts` verifies the same invariants against the
live database, plus the specific constraints (`users_email_unique`,
`sessions.last_used_at`, `workflow_transitions` FKs, `subscriptions.plan_id`,
nullable `created_by`, …).

## Migration workflow

```sh
bun install
docker compose up -d            # PostgreSQL on localhost:5433

# Generate a new migration from schema changes
cd packages/db && bun run db:generate

# Apply migrations to a fresh database
cd packages/db && bun run db:migrate

# Or sync an existing dev database to the schema (no migration artifacts)
cd packages/db && bun run db:push
```

> Note: `drizzle-kit push` prompts interactively in a TTY. In non-interactive
> shells apply the equivalent DDL directly (see `docs/` history for examples).

**Migration note (Dec 2026):** `db:migrate` uses the programmatic Drizzle
migrator (`packages/db/scripts/migrate.mjs`) for reliable non-interactive runs.
A fresh-DB migration blocker was found and fixed in
`packages/db/drizzle/0002_dizzy_deathbird.sql` (text-to-numeric asset column
conversions needed explicit `USING`/default handling). Fresh migration applies
successfully in local verification.

For an existing dev DB where schema is already present but
`drizzle.__drizzle_migrations` is empty, baseline the journal on a disposable
copy first, then apply if it matches:

```sh
cd packages/db
bun run db:baseline          # dry run
bun run db:baseline -- --apply
bun run db:migrate            # should report migrations already applied
```

`db:baseline` only inserts migration journal rows; it does **not** run schema
SQL. `db:push` remains the dev-sync fallback.

## Authentication (`pg_hba.conf`)

The bundled `pg_hba.conf` requires **scram-sha-256** password authentication
for all connections (local, IPv4 and IPv6). `trust` is never used. The dev role
is `onetok` / `onetok_dev`, matching `DATABASE_URL` in `.env`.

## Seeding

`apps/api/src/seed.ts` bootstraps a company, head-office branch, admin user
(password from the `SEED_ADMIN_PASSWORD` env var; a random password is
generated and printed when the var is unset), all permissions, and the Admin
role. It is idempotent — safe to run repeatedly.

## Testing

```sh
cd packages/db && bun run test    # schema integrity (unit) + live DB (integration)
```
