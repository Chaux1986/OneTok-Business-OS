# Accounting Module

Covers `apps/api/src/modules/accounting` and the finance schema in
`packages/db/src/schema/finance`.

## Journal entry lifecycle

1. **Create** (`POST /api/journal-entries/`) — validates the lines are
   balanced and that every line account belongs to the caller's company
   (`JournalService.assertAccountsInCompany`). The entry is saved as a
   `draft` with `periodId` resolved to the open period that covers the entry
   date, or `null` if none exists.
2. **Post** (`POST /api/journal-entries/:id/post`) — the entry must be a
   `draft` and must have a `periodId` whose period is `open`. Posting is a
   two-step process:
   - an **atomic claim** (`JournalEntryRepository.markPosted`) flips
     `draft → posted` with a `WHERE status = 'draft'` guard, so concurrent
     double-posts are impossible;
   - each line then updates the period's `account_balances` row in a single
     SQL statement via `AccountBalanceRepository.applyActivity`, which uses
     `ON CONFLICT DO UPDATE` with numeric-column arithmetic (no read-modify-
     write, no floating point).
   If a balance write fails, the entry is reverted to `draft` and the error
   rethrown.
3. **Void** (`POST /api/journal-entries/:id/void`) — requires the entry to
   be `posted`. It atomically claims the entry as `voided`
   (`markVoided`, `WHERE status = 'posted'`), then reverses every balance
   line with the negated amounts. A failed reversal reverts the entry to
   `posted`.

## Money handling

All money columns are `decimal(19,4)` and all balance arithmetic happens in
PostgreSQL. Service-level sums (period close, line balance checks, and every
report in `ReportingService` — trial balance, balance sheet, P&L, aged AR/AP,
customer/supplier statements, budget-vs-actual, cash flow) use the BigInt-backed
helpers in `apps/api/src/modules/accounting/money.ts`, never JavaScript
`Number()` accumulation, to avoid floating-point drift. Reports whose web
contract is string-typed (trial balance, balance sheet) return decimal strings;
number-typed reports (P&L, statements, cash flow) convert to `Number` only at
the output boundary.

The same rule applies across the accounting module: budget list totals,
multi-currency conversion and FX gain/loss, financial-ratio inputs, and
consolidation ownership/elimination arithmetic all accumulate with the
`money.ts` helpers (ratios themselves are floats by nature; their input sums
are not).

## Account balances

`account_balances` is keyed by `(account_id, period_id)` (unique index).
`applyActivity` sets `period_debit`/`period_credit` by adding the posted
deltas, and derives `closing_debit`/`closing_credit` from the account's
normal balance sign (asset/expense/cogs are debit-normal, everything else
credit-normal).

## Period closing

`PeriodService.close` blocks closing when unposted draft entries exist,
builds closing lines for income/expense accounts into retained earnings
(`equity` code `300`, which must exist), and posts them through the posting
engine before marking the period `closed`.

## Tenant isolation

Every accounting query is scoped to `companyId`. In particular:
- `JournalService.create/post/void` validate that every line account belongs
  to the entry's company (`AccountRepository.findByIdsInCompany`).
- `AccountService.getChildren` and account deletes scope child lookups to the
  caller's company.

## Seeded data

`apps/api/src/seed.ts` is idempotent and, on top of the auth data, now:

- seeds the `journal_entries.void` permission (previously the void route was
  unreachable for the seeded admin role), and
- creates an open `Period <year>` for the seeded company if no period exists,
  so journal entries can be created and posted out of the box.

## Audit findings and fixes

**Critical**

- Posting was not transactional and repeated the balance read-modify-write in
  `JournalService` and `PostingEngineService`; a concurrent post could double-
  apply. Now: atomic status claims + single-statement SQL balance updates.
- Balance arithmetic used JS `Number()`. Now SQL/BigInt decimal math.
- Journal lines were never checked against the entry's company, so a user of
  company A could post against company B's accounts. Now enforced at create,
  post, and void.

**High**

- Voiding did not reverse balances, silently leaving the ledger overstated.
  Now void reverses each posted line.
- Entries with no `periodId` posted "successfully" while skipping the ledger
  (and the open-period check had a `period &&` bug that treated a missing
  period as open). Posting now requires an assigned open period.
- `getNextNumber` interpolated its prefix as a bound parameter inside a regex
  string literal, so the query always failed at runtime and journal creation
  was broken end-to-end. Now inlines a sanitized pattern.

**Medium**

- `getNextNumber` MAX+1 was racy; `JournalEntryRepository.create` now retries
  with a fresh number on unique-constraint collisions.
- Balance upsert was SELECT-then-INSERT/UPDATE; `applyActivity` is atomic.
- Duplicated posting logic in `PostingEngineService` has been replaced by
  delegation to `JournalService`.
- DTO amounts/date were unvalidated strings; `journal.dto.ts` now validates
  the date and constrains amounts to `\d+(\.\d{1,4})?`.

**Low**

- `AccountService.getChildren` was not company-scoped; fixed.
