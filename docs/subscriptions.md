# Subscriptions & Billing

Covers `apps/api/src/modules/subscriptions` (plans, subscriptions, billing invoices, payments, usage) and the renewal scheduler wired in `apps/api/src/index.ts`.

## Core model

- **Plans** define `price`, `currency`, `billingCycle`, and active state.
- **Subscriptions** belong to a company and plan, track `status` (`active`/`cancelled` etc.), `startDate`, `renewDate`, and `cancelDate`.
- **Billing invoices** are subscription-scoped invoices with `billingPeriod`, amount, status (`pending`/`paid`/voided/cancelled), due/issued/paid timestamps, and optional `journalEntryId`.
- **Payments** are recorded against billing invoices (`completed` payments count toward outstanding).
- **Usage records** store metric/quantity/period per subscription; `GET /api/subscriptions/:id/usage-summary` aggregates totals (optionally by period).

## Billing engine behavior

`BillingEngineService` (`services/billing-engine.service.ts`) handles billing workflows:

- **Generate invoice** (`POST /api/billing-invoices/generate`): requires an active/non-cancelled subscription with an active plan. Invoice generation is idempotent per subscription + billing period; existing period invoices are returned. Creates the invoice + a line item, then posts a GL journal entry when posting accounts are available.
- **Record payment** (`POST /api/billing-invoices/:id/record-payment`): rejects non-positive amounts and voided/cancelled invoices. Records a completed payment, posts a Cash/AR journal entry when accounts are available, and marks the invoice `paid` when outstanding reaches zero.
- **Change plan** (`POST /api/subscriptions/:id/change-plan`): active subscriptions only. Computes a prorated adjustment for the remaining cycle when possible; creates an adjustment/credit billing invoice when the difference is non-zero, then updates the subscription plan.
- **Cancel** (`POST /api/subscriptions/:id/cancel`): marks the subscription cancelled and records `cancelDate`.
- **Renew** (`POST /api/subscriptions/:id/renew`): active subscriptions only. Generates the renewal-period invoice and advances `renewDate` by the plan billing cycle.
- **Process due renewals** (`POST /api/billing-invoices/renewals/process`): finds active subscriptions due for renewal (`renewDate <= now`) and runs renewal per subscription, returning per-item success/error results.

## GL posting

When accounting repositories/posting engine are configured and required accounts exist, billing posts balanced journal entries:

- Invoice generation: debit Accounts Receivable (`1100`), credit Revenue (`4000`).
- Payment: debit Cash (`1000`), credit Accounts Receivable (`1100`).

Posting uses the accounting posting engine; if accounts are missing, billing still records the business documents.

## Scheduled renewals

`RenewalScheduler` (`services/renewal-scheduler.service.ts`) runs periodic renewal passes in-process:

- Started from `apps/api/src/index.ts` after the API listens.
- Controlled by env config: `BILLING_RENEWAL_ENABLED` and `BILLING_RENEWAL_INTERVAL_MS`.
- Prevents overlapping runs, logs pass summaries, and logs per-subscription renewal failures.
- For multi-instance/externally scheduled deployments, disable the in-process scheduler (`BILLING_RENEWAL_ENABLED=false`) and trigger `POST /api/billing-invoices/renewals/process` from a single scheduler/cron owner.

## Tenant isolation & validation

- Routes require authentication; mutating routes require billing/subscription/payment permissions.
- Service/repository calls are company-scoped (`companyId` from the authenticated user).
- DTO validation is enforced at routes (including generate/record-payment/change-plan/cancel payloads).

## Tests

- `apps/api/src/__tests__/billing-engine.test.ts`
- `apps/api/src/__tests__/renewal-scheduler.test.ts`
- `apps/api/src/__tests__/scoping.subscriptions.test.ts`