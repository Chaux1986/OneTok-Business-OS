# Banking Module

Covers `apps/api/src/modules/banking` and the banking schema in
`packages/db/src/schema/banking`.

Entities: bank accounts, bank transactions, bank transfers, bank statements
(+ lines), bank rules, petty-cash funds (+ transactions), payment schedules,
EFT payments, cashbook entries, and bank reconciliations.

## Money handling

All money columns are `decimal(19,4)`. Service-level arithmetic uses the
BigInt-backed helpers in `apps/api/src/modules/accounting/money.ts`
(`addDecimal`, `subDecimal`, `mulDecimal`, `divDecimal`, `gtDecimal`,
`gteDecimal`, `ltDecimal`, `isZeroDecimal`, `negateDecimal`, `absDecimal`;
scale 10 000) — never JavaScript `Number()`, which would introduce
floating-point drift in running balances, transfer amounts, and totals.

Input money is validated before it reaches the service via the shared Zod
schemas in `apps/api/src/lib/zod-money.ts`:

- `moneyStringSchema` — `\d+(\.\d{1,4})?`, used for all money amounts;
- `rateStringSchema` — up to 8 decimal places, used for exchange rates;
- `percentStringSchema` — up to 2 decimal places, used for tax/percentages.

Validation failures return HTTP 422 with `VALIDATION_ERROR`.

## Update-DTO whitelists

Every `Update*Dto` is strict (`.strict()`) so unknown body keys are rejected
with 422 instead of being silently ignored. The route layer parses typed DTOs
into `*DtoType` and passes those to the service; no route casts raw request
bodies onto entities.

Additional request DTOs introduced for Module 8 hardening:

- `ImportBankStatementLinesDto` (`POST /bank-statements/:id/lines/import`) —
  accepts only a top-level array of line objects (date, type, description,
  reference, amount), never a wrapped object;
- `ToggleMatchDto` (`POST /reconciliations/:id/toggle-match`) — accepts only
  `{ entryId }`.

## Atomic balance updates

Account and petty-cash balances are updated in the same database transaction
as the transaction row that moves the money:

- `BankAccountRepository.createTransactionAndUpdateBalance(companyId,
  bankAccountId, txData, newBalance)` — inserts the bank transaction and
  updates `bank_accounts.current_balance` atomically;
- `PettyCashRepository.createTransactionAndUpdateBalance(fundId, companyId,
  txData, newBalance)` — inserts the petty-cash transaction and updates the
  fund balance atomically.

The new balance is computed up front with BigInt helpers
(`deposit`/`reimbursement` adds, `withdrawal`/`fee`/`expense` subtracts), so a
failed write cannot leave a transaction row without its matching balance
update. Bank transfers record the movement (source, destination, amount,
number) but do not post bank transactions or move account balances themselves;
they are journaled via separate transactions when appropriate.

## Tenant isolation

Every service method that touches a single record verifies the record belongs
to the caller's company before acting (`getById`, `update`, `delete`,
`createTransaction`, `markPaid`, `generateFile`, `toggleMatch`, `start`,
`complete`, etc.) and throws `NotFoundError` otherwise, so cross-tenant reads
and writes are indistinguishable from a missing row. List methods scope by
`companyId`. Bank account deletion additionally deletes dependent bank
transfers (the only dependent with `onDelete: "restrict"`) before removing
the account; all other dependents (transactions, statements, reconciliations,
EFT payments) cascade from the account at the database level.

## Per-entity contract

| Resource | Routes | Notes |
| --- | --- | --- |
| Bank accounts | `POST /api/bank-accounts`, `GET /:id`, `PUT /:id`, `DELETE /:id` | unique `code` per company; `openingBalance` seeds `currentBalance` |
| Bank transactions | `GET /api/bank-transactions`, `GET /:id` | routed through `BankAccountService.listTransactionsByCompany` / `getTransaction` |
| Account transactions | `POST /api/bank-accounts/:id/transactions` | atomic balance update |
| Bank transfers | `POST /api/bank-transfers`, `GET`, `GET /:id`, `DELETE /:id` | `BTR-000001` numbering; from/to must differ and belong to the company |
| Bank statements | `POST /api/bank-statements`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `POST /:id/lines/import`, `GET /:id/lines` | lines import validates the top-level array |
| Bank rules | `POST /api/bank-rules`, `GET`, `GET /:id`, `PUT /:id`, `DELETE /:id` | `companyId` is not accepted on update |
| Petty cash | `POST /api/petty-cash/funds`, `GET /funds`, `GET /funds/:id`, `PUT /funds/:id`, `DELETE /funds/:id`, `POST /funds/:id/transactions` | `topUp` / `withdrawal` via transactions, atomic fund balance |
| Payment schedules | `POST /api/payment-schedules`, `GET`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `POST /:id/mark-paid` | `markPaid` recomputes paid totals with decimal math |
| EFT payments | `POST /api/eft-payments`, `GET`, `GET /:id`, `PUT /:id`, `DELETE /:id`, `POST /:id/generate` | `generateFile` produces the EFT file content |
| Cashbook | `POST /api/cashbook`, `GET`, `GET /:id`, `PUT /:id`, `DELETE /:id` | `companyId` not accepted on update |
| Reconciliations | `POST /api/reconciliations`, `GET`, `GET /:id`, `POST /:id/start`, `POST /:id/toggle-match`, `POST /:id/match-all`, `POST /:id/unmatch-all`, `POST /:id/auto-match`, `POST /:id/complete`, `DELETE /:id` | `DELETE` only removes `draft` reconciliations (entries cascade); completed reconciliations are terminal and reject deletion |

## Verification

- Unit tests: `apps/api/src/__tests__/banking.services.test.ts` — 60 tests
  covering DTO whitelists/strict rejection, money validation, deposit /
  withdrawal / top-up / transfer math, tenant scoping across all entities,
  statement line import, `markPaid` totals, EFT file generation,
  reconciliation start/toggle/complete/auto-match, the account-delete cascade
  ordering, and transfer / reconciliation delete flows.
- Web/API contract: `CreateBankTransactionDto` requires `amount` as a
  `moneyStringSchema` string (never a JS number) and a non-empty `date`.
  Regression tests assert a numeric amount and a missing date are rejected,
  locking in the fix for the web "New Transaction" form (which previously sent
  `Number(amount)` and omitted `date`). The same string-contract fix was
  applied to the subscription web forms (`billing-invoices`, `payments`,
  `usage-records`, `subscription-plans`), which sent `Number(...)` to
  `z.string()` DTOs and always failed with 422.
- Live smoke tests exercised every route against the running API
  (`localhost:3000`), including cross-tenant 404/422 rejection, running
  balance updates, transfers, statement line import, `markPaid`, EFT file
  generation, reconciliation flows, and `DELETE` cleanup.
- Web UI: bank transfers now expose a delete action (list row + detail page)
  and draft reconciliations expose a delete action on the detail page, both
  with a confirmation dialog wired to the `DELETE` routes above.
- Gates: `bun run typecheck`, `bun run lint --max-warnings 0`,
  `bun test` in `apps/api` (222 tests total), and the web typecheck / build /
  vitest suite all pass.
