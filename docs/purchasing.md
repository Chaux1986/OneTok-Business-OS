# Purchasing Module

Covers `apps/api/src/modules/purchasing` and the purchasing schema in
`packages/db/src/schema/purchasing`.

## Document lifecycle and status transitions

All status changes go through atomic `updateStatusIf` repository methods
(`UPDATE ... WHERE status = from`), so a read-then-blind-write can never
double-advance or illegally transition a document:

- **Bills** (`POST /api/bills/`, `POST /api/bills/:id/post`, `void`): created
  as `draft`. `post` and `void` are `draft`-only.
- **Purchase orders** (`ALLOWED_TRANSITIONS` in `purchase-order.service.ts`):
  `draft -> confirmed|cancelled`, `confirmed -> cancelled`.
- **Purchase requests**: `draft -> approved|rejected` only. Approving records
  `approvedBy`/`approvedAt`. Deletion is `draft`-only.
- **Goods received notes**: `draft -> completed`. Deletion is `draft`-only.
- **RFQs** (`ALLOWED_TRANSITIONS` in `rfq.service.ts`):
  `draft -> sent|cancelled`, `sent -> awarded|cancelled`. Deletion is
  `draft`-only.
- **Approval requests**: `approveReject` only acts on `pending` requests;
  resolving an already-resolved request throws `BadRequestError`.

## Money handling

All monetary columns are `decimal(19,4)`. Amounts enter through DTOs using the
shared schemas in `apps/api/src/lib/zod-money.ts`, and all service arithmetic
uses BigInt string math from `apps/api/src/modules/accounting/money.ts`, never
JS `Number()`:

- **Bills**: `lineSubtotal = quantity * unitPrice - discount`,
  `lineTax = lineSubtotal * (taxRate / 100)`, summed into bill totals.
- **Purchase orders**: `lineTotal = unitPrice * quantity`, `lineTax` at the
  line rate, summed into order totals.
- **Vendor credits**: `lineSubtotal = quantity * unitPrice`, line tax summed.
- **Purchase requests**: `estimatedTotal = estimatedUnitPrice * quantity` per
  line.
- **Supplier evaluations**: `overallRating` is the average of the criteria
  scores via `addDecimal`/`divDecimal` (4-dp rounding).
- **Supplier payments** require a positive amount (`isPositive`, so
  `"0.0000"` is rejected).

## Supplier payment write-back

`POST /api/supplier-payments/` validates the supplier belongs to the company
and, when `billId` is supplied:

- the bill must exist in the same company
  (`BillRepository.findByIdInCompany`), otherwise `NotFoundError`,
- the bill must belong to the payment's supplier, otherwise `BadRequestError`,
- the bill must be `posted`, otherwise `BadRequestError`.

After inserting the payment, `BillRepository.applyPayment` atomically adds the
amount to `amountPaid` and flips the bill status to `paid` in the same
`UPDATE` when `amountPaid + amount >= total` (SQL `CASE`).

## Update-DTO whitelists

`PUT` bodies are parsed by strict whitelist schemas (`.strict()`) that only
accept genuinely updatable fields, so mass-assignment of `companyId`, `status`,
`number`, totals, or audit columns is impossible:

- `UpdateVendorCreditDto` — `date`, `reason`.
- `UpdateApprovalWorkflowDto` — `name`, `description`, `documentType`,
  `conditionField`, `conditionOperator`, `conditionValue`.
- `UpdateSupplierDto` — `name`, `email`, `phone`, `address`, `taxNumber`,
  `bankAccount`, `isActive`, `notes`.
- `SubmitForApprovalDto` — `documentType`, `documentId` (the POST `/requests`
  body).

Routes parse with these schemas instead of casting the raw body, so unknown or
protected keys are rejected at the boundary.

## Tenant isolation

Every read and write is scoped to `companyId`:

- **Bills / vendor credits / purchase orders / goods received notes**:
  the supplier must resolve to the caller's company (`NotFoundError`).
  Purchase orders also validate each line's product.
- **Supplier payments**: supplier, bill, and the bill/supplier cross-check are
  all company-scoped.
- **Purchase requests / supplier evaluations / goods received notes**: the
  `requestedBy`/`evaluatedBy`/`receivedBy` user must belong to the company.
- **RFQs**: `supplierIds` on create are each validated against the company;
  `submitResponse` requires the RFQ and the responding supplier to be in the
  caller's company.
- **Approval workflows**: all workflow and request reads/writes are
  company-scoped.

## RFQ response uniqueness

`POST /api/rfqs/responses` rejects a second response from the same supplier to
the same RFQ with `ConflictError` (HTTP 409). The repository check is backed by
a unique index `rfqs`/`rfq_responses` on `(rfq_id, supplier_id)`.

## Permission namespaces

Vendor credit routes use their own `vendor_credits.create/update/delete`
permissions (previously they reused the sales `credit_notes.*` namespace).
Approval workflow routes remain gated by `settings.update`.

## Audit findings and fixes

**Critical**

- Bill, purchase-order, vendor-credit, purchase-request, and
  supplier-evaluation totals were computed with JS `Number()` arithmetic,
  introducing floating-point error. Now BigInt string math with 4-dp rounding.
- `PUT /vendor-credits/:id` accepted a raw body cast, allowing arbitrary column
  writes (including `companyId`, `status`, and totals). Now parsed by
  `UpdateVendorCreditDto` and the service is typed.

**High**

- `PUT /approval-workflows/:id` and `POST /approval-workflows/requests` took
  unvalidated casts. Now parsed by `UpdateApprovalWorkflowDto` /
  `SubmitForApprovalDto`.
- RFQ responses were not company-scoped (an attacker could respond to another
  tenant's RFQ or as another tenant's supplier). Now validated.
- Bill/purchase-order/vendor-credit/supplier-payment create paths did not
  verify the supplier (or product/bill) belonged to the company. Now validated.
- Bill/purchase-order/purchase-request/GRN/RFQ status transitions were
  non-atomic with no transition map. Now `updateStatusIf` with allowed
  transitions.
- Approval requests could be actioned after they were resolved. Now
  `pending`-only.

**Medium**

- Money fields across purchasing DTOs were unvalidated `z.string()`. Now
  constrained by `moneyStringSchema`/`percentStringSchema`.
- Supplier evaluation `avgScore` used JS float division. Now decimal division.
- Duplicate RFQ responses returned a non-idempotent `BadRequestError`. Now
  `ConflictError` (409) with a backing unique index.
