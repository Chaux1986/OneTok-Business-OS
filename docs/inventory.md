# Inventory Module

Covers `apps/api/src/modules/inventory` and the inventory schema in
`packages/db/src/schema/inventory`.

## Stock adjustment semantics

`POST /api/stock-levels/adjust` (also `POST /api/products/:id/adjust-stock`)
runs through the single canonical `StockLevelService.adjustStock`:

- **`in`** — adds the quantity to the current stock level. A quantity of zero
  is rejected (`BadRequestError`).
- **`out`** — subtracts the quantity. The current level is checked first; an
  oversell is rejected with `BadRequestError` before any write.
- **`adjustment`** — treats the quantity as the *absolute* on-hand target and
  applies `quantity - currentOnHand` (negative deltas allowed).

All writes go through the repository's atomic upsert
`atomicAdjust`/`setQuantity` (`INSERT ... ON CONFLICT DO UPDATE`), so the
stock-level row is updated in one statement regardless of whether it exists
yet. Every adjustment records a `stock_movements` row.

## Transfers

`POST /api/stock-transfers/` validates the product and both branches belong to
the caller's company, rejects `fromBranchId === toBranchId` at the DTO
(`TransferStockDto.refine`), then calls the repository `transfer`, which
decrements the source branch and increments the destination branch in a single
transaction guarded by `quantity >= requested` (`gte`). A transfer below
available stock rolls back and returns `BadRequestError`. A `transfer`
movement row is recorded at the source branch.

## Stock counts

`POST /api/stock-counts/` creates a `draft` count and requires both a
company-scoped `warehouseId` and a company-scoped `branchId`. The `branchId`
column was added to `stock_counts` so completing a count can adjust stock on
the branch that was actually counted (previously counts had no branch context).

`POST /api/stock-counts/:id/complete` is `draft`-only:

- the count is flipped to `completed` via `updateStatusIf` (`UPDATE ... WHERE
  status = 'draft'`), so a second completion is rejected;
- each item is validated against the company and recorded in
  `stock_count_items` with its computed difference;
- for items where the counted quantity differs, stock is set to the counted
  quantity via `setQuantity` and an `adjustment` movement with
  `reference_type = 'stock_count'` is recorded.

Deletion is `draft`-only.

## Update-DTO whitelists

`PUT` bodies are parsed by strict whitelist schemas (`.strict()`) that only
accept genuinely updatable fields:

- `UpdateProductDto` — `categoryId`, `sku`, `name`, `description`, `type`,
  `unit`, `costPrice`, `sellPrice`, `taxRate`, `minStock`, `reorderPoint`,
  `barcode`, `trackBatch`, `trackSerial`, `isActive`.
- `UpdateProductCategoryDto` — `name`, `description`.
- `UpdateWarehouseDto` — `name`, `code`, `address`, `isActive`.
- `UpdateProductBatchDto` — `batchNo`, `expiryDate`, `quantity`, `costPrice`,
  `notes`.
- `UpdateSerialNumberDto` — `serialNo`, `status`.

Routes parse with these schemas instead of casting the raw body, so
`companyId`, `createdAt`, or other protected keys are rejected at the boundary
with HTTP 422. All update services are typed with the DTO types instead of
`Record<string, unknown>`.

## Money and validation

Monetary fields use the shared `moneyStringSchema` (decimal `(19,4)` strings)
and `percentStringSchema`; serial statuses are constrained to
`in_stock | sold | reserved | returned | damaged`; quantities are
nonnegative integers. `AdjustStockDto` rejects negative quantities. The
inventory valuation report computes `value = costPrice * quantity` per product
and `totalValue` using BigInt string math, never JS `Number()`.

## Tenant isolation

Every read and write is scoped to `companyId`:

- **Product / warehouse / category / batch / serial / stock-count create**
  validate referenced resources belong to the caller's company
  (`NotFoundError` otherwise).
- **Stock adjustment / transfer** validate the product and each branch against
  the company before touching stock.
- **Batch and serial creates** validate both the product and (for batches) the
  warehouse; cross-tenant references return `NotFoundError`.
- **Stock counts** validate the warehouse and branch; `complete` validates the
  count and every item's product.

## Audit findings and fixes

**Critical**

- `adjustStock` had a duplicate implementation (one on the stock-level service
  and a second, divergent one reached via `products/:id/adjust-stock`), and
  transfers were non-atomic (read-then-write, so a concurrent transfer could
  oversell). Now a single canonical service with repository-level atomic
  upserts and a guarded `transfer` transaction.
- Transfers did not validate the destination branch belonged to the company and
  could create a stock level under a foreign branch. Now both branches are
  company-scoped.

**High**

- `PUT` routes for product categories, products, warehouses, batches, and
  serial numbers parsed the raw body (`request.body as Record<string,
  unknown>`), allowing mass-assignment of `companyId` and other columns. Now
  strict whitelist DTOs.
- Stock counts carried no branch context, so completing a count adjusted stock
  without knowing which branch it referred to. `branchId` added to
  `stock_counts` (with index) and validated on create/complete.
- Product/warehouse/batch/serial/stock-count creates did not verify that the
  referenced product, warehouse, or branch belonged to the company. Now
  validated.

**Medium**

- `adjustStock` quantities were unbounded; negative quantities were accepted.
  Now nonnegative integers, zero rejected for `in`/`out`.
- Money fields across product/batch DTOs were unvalidated strings. Now
  constrained by `moneyStringSchema`/`percentStringSchema`.
- `inventoryValuation` multiplied `costPrice` with JS floats. Now BigInt
  decimal string math.
