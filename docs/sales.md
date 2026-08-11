# Sales Module

Covers `apps/api/src/modules/sales` and the sales schema in
`packages/db/src/schema/sales`.

## Document lifecycle and status transitions

- **Invoices** (`POST /api/invoices/`, `POST /api/invoices/:id/post`, ...) are
  created as `draft`. `post` and `void` only succeed from `draft`; they go
  through `InvoiceRepository.updateStatusIf(id, from, to)`, an atomic
  `UPDATE ... WHERE status = from`, so posting twice throws `BadRequestError`
  instead of silently overwriting state.
- **Quotes** follow the same pattern: `accept`/`void` are `draft`-only atomic
  transitions (`QuoteRepository.updateStatusIf`).
- **Sales orders** have an explicit transition map
  (`ALLOWED_TRANSITIONS` in `sales-order.service.ts`):
  `draft -> confirmed|cancelled`, `confirmed -> cancelled`. Anything else is
  rejected with `BadRequestError`, and the write is an atomic
  `updateStatusIf` keyed on the current status.
- **Collections** are created `open`; `markCompleted` refuses to re-complete
  an already completed collection.

## Money handling

All monetary columns are `decimal(19,4)`. Amounts enter through DTOs that use
the shared schemas in `apps/api/src/lib/zod-money.ts`
(`moneyStringSchema` 4-dp, `rateStringSchema` 8-dp, `percentStringSchema`
2-dp). All service arithmetic goes through
`apps/api/src/modules/accounting/money.ts`
(`addDecimal`/`subDecimal`/`mulDecimal`/`divDecimal`, BigInt string math),
never JS `Number()`:

- **Invoices / quotes / credit notes / debit notes**: each line computes
  `lineSubtotal = quantity * unitPrice - discount`, `lineTax = lineSubtotal *
  (taxRate / 100)`, then totals are summed across lines. Lines persist
  `subtotal`/`taxAmount`/`total` in the DTO-shaped column set.
- **Sales orders**: `lineTotal = unitPrice * quantity`,
  `lineTax = lineTotal * (taxRate / 100)`, summed into the order totals.
- **Receipts** require a positive amount (`isPositive`, so `"0.0000"` is
  rejected) and write back to the invoice.

## Receipt payment write-back

`POST /api/receipts/` validates the customer belongs to the company and, when
`invoiceId` is supplied:

- the invoice must exist **in the same company**
  (`InvoiceRepository.findByIdInCompany`), otherwise `NotFoundError`, and
- the invoice must belong to the receipt's customer, otherwise
  `BadRequestError`.

After inserting the receipt, `InvoiceRepository.applyPayment` atomically adds
the amount to `amountPaid` and flips the invoice status to `paid` in the same
`UPDATE` when `amountPaid + amount >= total` (SQL `CASE`). This keeps the
receipt and the invoice ledger consistent.

## Update-DTO whitelists

`PUT`/`PATCH` bodies for documents and reference data are parsed by strict
whitelist schemas (`.strict()`) that only accept the genuinely updatable
fields, so mass-assignment of `companyId`, `status`, `number`, totals, or
audit columns is impossible:

- `UpdateCreditNoteDto` — `date`, `reason`.
- `UpdateDebitNoteDto` — `date`, `reason`.
- `UpdateDeliveryNoteDto` — `date`, `reference`, `notes`.
- `UpdateCollectionDto` — `assignedTo`, `contactMethod`, `notes`,
  `followUpDate` (status is changed via `markCompleted`, not a raw update).
- `UpdateCustomerGroupDto` — `name`, `description`, `color`.

The routes parse the request body with these schemas instead of casting the
raw body, so unknown or protected keys are rejected at the boundary.

## Tenant isolation

Every read and write is scoped to `companyId`:

- **Invoices / quotes / sales orders / credit notes / debit notes / delivery
  notes**: the customer (and, for sales orders, each line's product) must
  resolve to the caller's company, otherwise `NotFoundError`.
- **Receipts / collections**: the customer, the invoice, and the assigned
  user must all belong to the caller's company.
- **Customer pricing / discounts**: `customerId`, `productId`, and
  `customerGroupId` references are validated against the company before
  create.
- **Sales targets / sales performance**: the assigned / target user must be
  in the same company.
- **Promotions**: `getById`/`update`/`delete` check
  `promo.companyId === companyId`.
- **Customer groups / credit limits**: resolved through company-scoped
  repository lookups.

## Promotion code uniqueness

`POST /api/promotions/` rejects a duplicate code in the company with
`ConflictError` (HTTP 409). `update` re-checks uniqueness while excluding the
row being edited, so a promotion can keep its own code.

## Sales target status

`SalesTargetService.update` validates `status` against
`["active", "completed", "cancelled"]` and only persists the updatable
fields (`actualRevenue`, `actualOrders`, `actualNewCustomers`, `status`,
`notes`).

## Audit findings and fixes

**High**

- Cross-tenant IDORs across invoice, quote, sales-order, credit-note,
  debit-note, delivery-note, receipt, collection, customer-pricing, discount,
  sales-target, and sales-performance create/update/delete paths. All now
  resolve the customer, product, invoice, group, or user through
  company-scoped checks.
- Document totals were computed with JS `Number()` arithmetic, introducing
  floating-point error. Now BigInt string math (`money.ts`) with 4-dp
  rounding.
- Invoice/quote/order status transitions were non-atomic: `post`/`void`/
  `accept`/`confirm` read then blindly wrote status, allowing double-post and
  illegal transitions. Now `updateStatusIf` guards with `WHERE status = from`.
- Receipts never updated the invoice's `amountPaid`, so an invoice could be
  over-collected without the ledger noticing. Now `applyPayment` accumulates
  and flips the invoice to `paid` atomically.
- Unvalidated amounts across sales DTOs; now constrained by
  `moneyStringSchema`/`percentStringSchema`.
- Update endpoints accepted raw bodies (mass-assignment of `companyId`,
  `status`, totals). Now strict whitelist DTOs.
- Promotion duplicate codes were `BadRequestError`; now `ConflictError` (409),
  and uniqueness is enforced on update too.
- Sales targets accepted arbitrary `status` values; now whitelisted.
