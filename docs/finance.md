# Finance Module

Covers `apps/api/src/modules/finance` and the finance schema in
`packages/db/src/schema/finance`.

## Fixed assets

- **Create** (`POST /api/fixed-assets/`) accepts a `depreciationMethod` of
  `straight_line` or `declining_balance`; the service also accepts the legacy
  `declining` spelling so existing clients keep working.
- **Depreciation** (`POST /api/fixed-assets/:id/depreciate` and
  `POST /api/fixed-assets/run-depreciation`) is implemented by
  `FixedAssetService.applyDepreciation`, which:
  - re-reads the asset inside a `db.transaction`,
  - caps the period amount at the remaining book value (`currentValue` minus
    `residualValue`), so accumulated depreciation can never overshoot,
  - inserts the `depreciation_schedules` row with `onConflictDoNothing` keyed
    on `(asset_id, period_date)` (unique index `ds_asset_period_unique`), so
    running the period twice is a no-op instead of a double write, and
  - writes `currentValue`/`accumulatedDepreciation` using the **capped**
    amount.
- Monthly amounts are computed with BigInt string math
  (`calcMonthlyDepreciation`): straight-line is
  `(purchaseCost − residualValue) / usefulLifeMonths`; declining balance uses
  `2 / usefulLifeMonths` against the current value. A fully depreciated asset
  returns `0`. The method never returns a negative amount and the `/depreciate`
  body amount is accepted as a string.

## Exchange rates

- Rates are stored per company and currency pair in `exchange_rates` with a
  unique index `exchange_rates_company_pair_unique` on
  `(company_id, from_currency, to_currency)`, so a pair can only exist once.
- `POST /api/exchange-rates/` is an **upsert**: `ExchangeRateRepository.upsert`
  uses `onConflictDoUpdate` on the company/pair, returning the same row when a
  rate is updated.
- `GET /api/exchange-rates/convert?amount&from&to` converts with
  `mulDecimal`; a missing pair throws `NotFoundError` (it used to silently
  return `{ rate: "0" }`). Same-currency conversion returns a rate of one.

## Tax returns

- `POST /api/tax-returns/:id/calculate` computes GST at `0.10` from
  `totalSales`/`totalPurchases` using string math (`mulDecimal`/`subDecimal`),
  never `Number()`.
- `POST /api/tax-returns/:id/file` and `calculateFromInvoices` refuse to touch
  a return whose status is `filed` (`BadRequestError`), so a filed return is
  immutable.

## Tenant isolation

Every read and write is scoped to `companyId`:

- Fixed assets, asset categories/valuations/disposals/transfers/maintenance:
  `getById`, `listByAsset`, `update`, and `delete` resolve the row through the
  company-scoped repository (e.g. `findByIdInCompany`), so a caller from
  company A gets a 404 for company B's records. Valuations and disposals also
  validate the target asset before writing.
- Exchange rates, tax returns, and all compliance records
  (WHT / IRC / annual returns) check `existing.companyId === companyId` before
  update/delete.
- SWT brackets and super funds resolve through company-scoped repository
  lookups; super-fund employee assignments verify the employee belongs to the
  same company.

## Compliance record immutability

- IRC (`irc.service.ts`) and annual returns (`annual-return.service.ts`) reject
  `update`/`delete` once a record is `filed` with a `BadRequestError`.
  `file()` itself rejects an already-filed record.
- WHT records are company-scoped on delete (`wht.service.ts`), so a caller
  from another tenant gets a 404 instead of deleting a foreign record.
- Annual-return `create` derives `taxableIncome = totalRevenue − totalExpenses`
  and `balanceDue = taxLiability − taxPaid` with string math when not supplied.

## Money handling

All monetary columns are `decimal(19,4)`, exchange rates `decimal(19,8)`,
percentages `decimal(5,2)`. Amounts enter through DTOs that use the shared
schemas in `apps/api/src/lib/zod-money.ts`:
`moneyStringSchema` (4-dp positive), `rateStringSchema` (8-dp), and
`percentStringSchema` (2-dp). All service arithmetic goes through
`apps/api/src/modules/accounting/money.ts`
(`mulDecimal`/`divDecimal`/`subDecimal`/`addDecimal`, rounding half-away-from-
zero at 4 dp), never JS `Number()`.

## Schema DDL applied

Live database changes (manual DDL, matching the migration workflow in
`docs/database.md`):

```sql
DROP INDEX IF EXISTS exchange_rates_currency_idx;
CREATE UNIQUE INDEX exchange_rates_company_pair_unique
  ON exchange_rates (company_id, from_currency, to_currency);

CREATE UNIQUE INDEX ds_asset_period_unique
  ON depreciation_schedules (asset_id, period_date);

ALTER TABLE asset_valuations  ALTER COLUMN previous_value TYPE decimal(19,4);
ALTER TABLE asset_valuations  ALTER COLUMN new_value      TYPE decimal(19,4);
ALTER TABLE asset_valuations  ALTER COLUMN change_amount  TYPE decimal(19,4);
ALTER TABLE asset_valuations  ALTER COLUMN change_percent TYPE decimal(19,4);
ALTER TABLE asset_disposals   ALTER COLUMN proceeds       DROP DEFAULT,
                              ALTER COLUMN proceeds       TYPE decimal(19,4),
                              ALTER COLUMN proceeds       SET DEFAULT '0';
ALTER TABLE asset_disposals   ALTER COLUMN cost           DROP DEFAULT,
                              ALTER COLUMN cost           TYPE decimal(19,4),
                              ALTER COLUMN cost           SET DEFAULT '0';
ALTER TABLE asset_disposals   ALTER COLUMN gain_loss      TYPE decimal(19,4);
ALTER TABLE asset_maintenance ALTER COLUMN cost           DROP DEFAULT,
                              ALTER COLUMN cost           TYPE decimal(19,4),
                              ALTER COLUMN cost           SET DEFAULT '0';
ALTER TABLE asset_categories  ALTER COLUMN useful_life_months TYPE decimal(5,0);
```

## Audit findings and fixes

**Critical**

- Depreciation over-accrued `accumulatedDepreciation` when the computed amount
  exceeded the remaining book value. Now capped at remaining book value.
- Depreciation was non-atomic and non-idempotent: the same period could be
  applied repeatedly and a failure between the read and the write left the
  schedule and balances inconsistent. Now transactional, with a
  `(asset_id, period_date)` unique index and `onConflictDoNothing`.

**High**

- Cross-tenant IDORs across asset valuation/disposal/transfer/maintenance,
  SWT-bracket update/delete, super-fund update/delete/assign/getEmployeeFunds,
  and WHT delete. All now resolve rows through company-scoped repositories.
- `calculateFromInvoices` mutated filed returns and used JS `Number()` math.
  Now rejected when filed, and string-math based.
- `parseFloat` in WHT and annual-return services. Now BigInt string math.
- IRC/annual-return update/delete after filing. Now immutable once filed.
- Exchange-rate conversion returned `{ rate: "0" }` for a missing pair. Now
  `NotFoundError`.
- `PUT /:id` bodies were not parsed by a DTO in several asset routes; now
  parsed with `CreateXxxDto.partial()`.

**Medium**

- Fixed-asset `/depreciate` body amount was a JS `number`; now a string.
- No unique constraint on exchange-rate pairs; added
  `exchange_rates_company_pair_unique`.
- SWT bracket overlap was not checked on create/update; `assertNoOverlap`
  rejects brackets whose range intersects an existing one.
- Unvalidated amount strings across finance/compliance DTOs; now constrained
  by `moneyStringSchema`/`rateStringSchema`/`percentStringSchema`.
- `depreciationMethod` enum mismatch (`declining` in the service vs
  `declining_balance` in the DTO); the service accepts both spellings.
