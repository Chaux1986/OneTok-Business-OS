import { BadRequestError, NotFoundError } from "@onetok/shared";
import type { SubscriptionRepository } from "../repositories/subscription.repository.js";
import type { SubscriptionPlanRepository } from "../repositories/plan.repository.js";
import type { BillingInvoiceRepository } from "../repositories/invoice.repository.js";
import type { BillingInvoiceLineRepository } from "../repositories/invoice-line.repository.js";
import type { PaymentRepository } from "../repositories/payment.repository.js";
import type { UsageRecordRepository } from "../repositories/usage.repository.js";
import type { NotificationService } from "../../notifications/services/notification.service.js";
import type { AccountRepository } from "../../accounting/repositories/account.repository.js";
import type { PostingEngineService } from "../../accounting/services/posting-engine.service.js";
import { subDecimal, mulDecimal, absDecimal, isZeroDecimal, ltDecimal, addDecimal } from "../../accounting/money.js";

interface BillingDeps {
  subscriptions: SubscriptionRepository;
  plans: SubscriptionPlanRepository;
  invoices: BillingInvoiceRepository;
  invoiceLines: BillingInvoiceLineRepository;
  payments: PaymentRepository;
  usage: UsageRecordRepository;
  notifications: NotificationService;
  accounts?: AccountRepository;
  postingEngine?: PostingEngineService;
}

const DEFAULT_DUE_DAYS = 14;

const AR_ACCOUNT_CODE = "1100";
const REVENUE_ACCOUNT_CODE = "4000";
const CASH_ACCOUNT_CODE = "1000";

type Tx = Parameters<Parameters<typeof import("@onetok/db").db.transaction>[0]>[0];

type SubscriptionRow = NonNullable<Awaited<ReturnType<SubscriptionRepository["findById"]>>>;
type PlanRow = NonNullable<Awaited<ReturnType<SubscriptionPlanRepository["findById"]>>>;
type InvoiceRow = NonNullable<Awaited<ReturnType<BillingInvoiceRepository["findById"]>>>;

export class BillingEngineService {
  constructor(private readonly deps: BillingDeps) {}

  async generateInvoice(
    subscriptionId: string,
    companyId: string,
    actorId: string | null,
    opts: { period?: string; dueDays?: number } = {},
  ) {
    const subscription = await this.getSubscription(subscriptionId, companyId);
    if (subscription.status === "cancelled") throw new BadRequestError("Cancelled subscription cannot be billed");
    if (!subscription.planId) throw new BadRequestError("Subscription has no plan");

    const period = opts.period ?? periodLabel(new Date());
    const existing = await this.deps.invoices.findBySubscriptionIdInPeriod(subscriptionId, period);
    if (existing) {
      const lines = await this.deps.invoiceLines.findByInvoiceIdInCompany(existing.id, companyId);
      return { invoice: existing, lines, existing: true };
    }

    const plan = await this.deps.plans.findById(subscription.planId);
    if (!plan || plan.isActive === false) throw new BadRequestError("Subscription plan is not active");

    const issuedDate = new Date();
    const number = await this.nextInvoiceNumber(companyId, "INV", issuedDate);

    const created = await this.deps.invoices.withTransaction(async (tx) => {
      const invoice = await this.deps.invoices.create({
        companyId,
        subscriptionId,
        number,
        billingPeriod: period,
        amount: plan.price,
        status: "pending",
        dueDate: toDateString(addDays(issuedDate, opts.dueDays ?? DEFAULT_DUE_DAYS)),
        issuedDate: toDateString(issuedDate),
      }, tx);

      const line = await this.deps.invoiceLines.create({
        companyId,
        invoiceId: invoice.id,
        subscriptionId,
        description: `${plan.name} - ${period}`,
        quantity: "1",
        unitPrice: plan.price,
        amount: plan.price,
      }, tx);

      const journalEntryId = await this.postInvoiceEntry(
        invoice,
        companyId,
        actorId ?? companyId,
        `Billing invoice ${number} for ${plan.name} (${period})`,
        tx,
      );
      const finalInvoice = journalEntryId
        ? ((await this.deps.invoices.update(invoice.id, { journalEntryId }, tx)) ?? { ...invoice, journalEntryId })
        : invoice;

      return { invoice: finalInvoice, line, journalEntryId };
    });

    await this.notify(companyId, actorId, "billing", "Invoice generated", `Invoice ${number} for ${plan.name} (${period})`, `/billing-invoices/${created.invoice.id}`, {
      invoiceId: created.invoice.id,
      subscriptionId,
      amount: plan.price,
      period,
    });

    return { invoice: created.invoice, lines: [created.line], existing: false };
  }

  async renew(subscriptionId: string, companyId: string, actorId: string | null) {
    const subscription = await this.getSubscription(subscriptionId, companyId);
    if (subscription.status !== "active") throw new BadRequestError("Only active subscriptions can be renewed");
    if (!subscription.planId) throw new BadRequestError("Subscription has no plan");

    const plan = await this.deps.plans.findById(subscription.planId);
    if (!plan || plan.isActive === false) throw new BadRequestError("Subscription plan is not active");

    const anchor = subscription.renewDate ?? subscription.startDate ?? new Date();
    const period = periodLabel(anchor);
    const { invoice } = await this.generateInvoice(subscriptionId, companyId, actorId, { period });

    const nextRenew = addBillingCycle(anchor, plan.billingCycle ?? "monthly");
    const updated = await this.deps.subscriptions.update(subscriptionId, { renewDate: nextRenew, updatedAt: new Date() });

    await this.notify(companyId, actorId, "billing", "Subscription renewed", `Next billing date is ${nextRenew.toISOString()}`, `/subscriptions/${subscriptionId}`, {
      subscriptionId,
      nextRenewDate: nextRenew.toISOString(),
      invoiceId: invoice.id,
    });

    return { subscription: updated ?? subscription, invoice };
  }

  async changePlan(subscriptionId: string, planId: string, companyId: string, actorId: string) {
    const subscription = await this.getSubscription(subscriptionId, companyId);
    if (subscription.status !== "active") throw new BadRequestError("Only active subscriptions can change plans");

    if (subscription.planId === planId) {
      return { subscription, adjustmentInvoice: null };
    }

    const plan = await this.deps.plans.findById(planId);
    if (!plan) throw new NotFoundError("Subscription plan not found");
    if (plan.isActive === false) throw new BadRequestError("Subscription plan is not active");

    const oldPlan = subscription.planId ? await this.deps.plans.findById(subscription.planId) : null;
    let adjustmentInvoice: InvoiceRow | null = null;
    if (oldPlan && subscription.renewDate) {
      const diff = computeProratedDiff(oldPlan, plan, subscription.renewDate);
      if (!isZeroDecimal(diff)) {
        adjustmentInvoice = await this.createAdjustmentInvoice(subscription, oldPlan, plan, diff, companyId, actorId);
      }
    }

    const updated = await this.deps.subscriptions.update(subscriptionId, { planId, updatedAt: new Date() });

    await this.notify(companyId, actorId, "billing", "Plan changed", `Subscription changed to ${plan.name}`, `/subscriptions/${subscriptionId}`, {
      subscriptionId,
      fromPlanId: subscription.planId,
      toPlanId: planId,
    });

    return { subscription: updated ?? subscription, adjustmentInvoice };
  }

  async recordPayment(
    invoiceId: string,
    companyId: string,
    actorId: string,
    data: { amount: string; method?: string; reference?: string },
  ) {
    const invoice = await this.deps.invoices.findById(invoiceId);
    if (!invoice || invoice.companyId !== companyId) throw new NotFoundError("Billing invoice not found");
    if (invoice.status === "voided" || invoice.status === "cancelled") {
      throw new BadRequestError("Cannot record a payment against a voided or cancelled invoice");
    }

    const amount = Number(data.amount);
    if (!Number.isFinite(amount) || amount <= 0) throw new BadRequestError("Payment amount must be greater than zero");

    const now = new Date();

    const result = await this.deps.payments.withTransaction(async (tx) => {
      const payment = await this.deps.payments.create({
        companyId,
        invoiceId,
        amount: data.amount,
        method: data.method ?? null,
        reference: data.reference ?? null,
        status: "completed",
        paidAt: now,
      }, tx);

      const journalEntryId = await this.postPaymentEntry(payment, invoice, companyId, actorId, tx);
      if (journalEntryId) {
        await this.deps.payments.update(payment.id, { journalEntryId }, tx);
      }

      const paidSoFar = await this.deps.payments.sumCompletedByInvoiceId(invoiceId, tx);
      let outstanding = subDecimal(String(invoice.amount), String(paidSoFar));
      if (ltDecimal(outstanding, "0")) outstanding = "0";

      let updated: InvoiceRow | null = null;
      if (isZeroDecimal(outstanding)) {
        updated = await this.deps.invoices.update(invoiceId, { status: "paid", paidAt: now }, tx);
      }

      return { payment, updated, paidSoFar, outstanding };
    });

    if (isZeroDecimal(result.outstanding)) {
      await this.notify(companyId, actorId, "billing", "Invoice paid", `Invoice ${invoice.number ?? ""} has been fully paid`, `/billing-invoices/${invoiceId}`, {
        invoiceId,
        amount: data.amount,
        status: "paid",
      });
    } else {
      await this.notify(companyId, actorId, "billing", "Payment recorded", `Partial payment received on invoice ${invoice.number ?? ""}`, `/billing-invoices/${invoiceId}`, {
        invoiceId,
        amount: data.amount,
        status: "partial",
      });
    }

    return {
      payment: result.payment,
      invoice: result.updated ?? invoice,
      paidSoFar: result.paidSoFar,
      outstanding: result.outstanding,
    };
  }

  async cancelSubscription(subscriptionId: string, companyId: string, actorId: string, reason?: string) {
    const subscription = await this.getSubscription(subscriptionId, companyId);
    if (subscription.status === "cancelled") throw new BadRequestError("Subscription is already cancelled");

    const now = new Date();
    const updated = await this.deps.subscriptions.update(subscriptionId, { status: "cancelled", cancelDate: now, updatedAt: now });

    await this.notify(companyId, actorId, "billing", "Subscription cancelled", reason ?? "Your subscription has been cancelled", `/subscriptions/${subscriptionId}`, {
      subscriptionId,
      reason,
    });

    return updated ?? subscription;
  }

  async usageSummary(subscriptionId: string, companyId: string, period?: string) {
    const subscription = await this.getSubscription(subscriptionId, companyId);
    const records = await this.deps.usage.findBySubscriptionIdInCompany(subscriptionId, companyId);
    const filtered = period ? records.filter((r) => r.period === period) : records;

    const totals = new Map<string, string>();
    for (const record of filtered) {
      const prev = totals.get(record.metric) ?? "0";
      totals.set(record.metric, addDecimal(prev, String(record.quantity)));
    }

    return {
      subscriptionId,
      period: period ?? null,
      metrics: [...totals.entries()].map(([metric, total]) => ({ metric, total })),
    };
  }

  async invoiceLines(invoiceId: string, companyId: string) {
    const invoice = await this.deps.invoices.findById(invoiceId);
    if (!invoice || invoice.companyId !== companyId) throw new NotFoundError("Billing invoice not found");
    return this.deps.invoiceLines.findByInvoiceIdInCompany(invoiceId, companyId);
  }

  private async getSubscription(subscriptionId: string, companyId: string): Promise<SubscriptionRow> {
    const subscription = await this.deps.subscriptions.findById(subscriptionId);
    if (!subscription || subscription.companyId !== companyId) throw new NotFoundError("Subscription not found");
    return subscription;
  }

  private async nextInvoiceNumber(companyId: string, prefix: string, date: Date): Promise<string> {
    const count = await this.deps.invoices.countByCompanyId(companyId);
    const yyyymm = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}`;
    return `${prefix}-${yyyymm}-${String(count + 1).padStart(4, "0")}`;
  }

  private async createAdjustmentInvoice(
    subscription: SubscriptionRow,
    oldPlan: PlanRow,
    newPlan: PlanRow,
    diff: string,
    companyId: string,
    actorId: string,
  ): Promise<InvoiceRow> {
    const issuedDate = new Date();
    const period = periodLabel(issuedDate);
    const number = await this.nextInvoiceNumber(companyId, "ADJ", issuedDate);
    const amount = diff;

    const created = await this.deps.invoices.withTransaction(async (tx) => {
      const invoice = await this.deps.invoices.create({
        companyId,
        subscriptionId: subscription.id,
        number,
        billingPeriod: period,
        amount,
        status: "pending",
        dueDate: toDateString(addDays(issuedDate, DEFAULT_DUE_DAYS)),
        issuedDate: toDateString(issuedDate),
      }, tx);

      await this.deps.invoiceLines.create({
        companyId,
        invoiceId: invoice.id,
        subscriptionId: subscription.id,
        description: `Plan change proration (${oldPlan.name} -> ${newPlan.name})`,
        quantity: "1",
        unitPrice: amount,
        amount,
      }, tx);

      const journalEntryId = await this.postInvoiceEntry(
        invoice,
        companyId,
        actorId,
        `Plan change proration (${oldPlan.name} -> ${newPlan.name})`,
        tx,
      );
      if (journalEntryId) {
        await this.deps.invoices.update(invoice.id, { journalEntryId }, tx);
      }

      return { invoice, journalEntryId };
    });

    await this.notify(companyId, actorId, "billing", "Proration invoice issued", `Invoice ${number} for plan change between ${oldPlan.name} and ${newPlan.name}`, `/billing-invoices/${created.invoice.id}`, {
      invoiceId: created.invoice.id,
      subscriptionId: subscription.id,
      amount,
    });

    return created.invoice;
  }

  async processDueRenewals(before: Date = new Date()) {
    const due = await this.deps.subscriptions.findDueForRenewal(before);
    const results: Array<{ subscriptionId: string; companyId: string; success: boolean; invoiceId?: string; error?: string }> = [];

    for (const subscription of due) {
      try {
        const result = await this.renew(subscription.id, subscription.companyId, null);
        results.push({ subscriptionId: subscription.id, companyId: subscription.companyId, success: true, invoiceId: result.invoice.id });
      } catch (error) {
        results.push({ subscriptionId: subscription.id, companyId: subscription.companyId, success: false, error: (error as Error).message });
      }
    }

    return { processed: results.length, results };
  }

  private async postInvoiceEntry(
    invoice: InvoiceRow,
    companyId: string,
    userId: string,
    description: string,
    tx: Tx,
  ): Promise<string | null> {
    const accountRepo = this.deps.accounts;
    const postingEngine = this.deps.postingEngine;
    if (!accountRepo || !postingEngine) return null;

    const arAccount = await accountRepo.findByCodeAndCompany(AR_ACCOUNT_CODE, companyId, tx);
    const revenueAccount = await accountRepo.findByCodeAndCompany(REVENUE_ACCOUNT_CODE, companyId, tx);

    if (!arAccount) {
      throw new NotFoundError(`Accounts Receivable account (${AR_ACCOUNT_CODE}) not found. Create it in the chart of accounts before billing.`);
    }
    if (!revenueAccount) {
      throw new NotFoundError(`Revenue account (${REVENUE_ACCOUNT_CODE}) not found. Create it in the chart of accounts before billing.`);
    }

    const amount = String(invoice.amount);
    const abs = absDecimal(amount);
    const debitSide = !ltDecimal(amount, "0");
    const entry = await postingEngine.createAndPost({
      companyId,
      userId,
      date: invoice.issuedDate ?? toDateString(new Date()),
      type: "billing_invoice",
      description,
      reference: invoice.number ?? undefined,
      lines: debitSide
        ? [
            { accountId: arAccount.id, debit: abs, credit: "0", description: "Accounts Receivable" },
            { accountId: revenueAccount.id, debit: "0", credit: abs, description: "Subscription Revenue" },
          ]
        : [
            { accountId: arAccount.id, debit: "0", credit: abs, description: "Accounts Receivable" },
            { accountId: revenueAccount.id, debit: abs, credit: "0", description: "Subscription Revenue" },
          ],
    }, tx);

    return entry.id;
  }

  private async postPaymentEntry(
    payment: Awaited<ReturnType<PaymentRepository["create"]>>,
    invoice: InvoiceRow,
    companyId: string,
    actorId: string,
    tx: Tx,
  ): Promise<string | null> {
    const accountRepo = this.deps.accounts;
    const postingEngine = this.deps.postingEngine;
    if (!accountRepo || !postingEngine) return null;

    const cashAccount = await accountRepo.findByCodeAndCompany(CASH_ACCOUNT_CODE, companyId, tx);
    const arAccount = await accountRepo.findByCodeAndCompany(AR_ACCOUNT_CODE, companyId, tx);

    if (!cashAccount) {
      throw new NotFoundError(`Cash account (${CASH_ACCOUNT_CODE}) not found. Create it in the chart of accounts before recording payments.`);
    }
    if (!arAccount) {
      throw new NotFoundError(`Accounts Receivable account (${AR_ACCOUNT_CODE}) not found. Create it in the chart of accounts before recording payments.`);
    }

    const entry = await postingEngine.createAndPost({
      companyId,
      userId: actorId,
      date: payment.paidAt ? payment.paidAt.toISOString().slice(0, 10) : toDateString(new Date()),
      type: "billing_payment",
      description: `Payment for billing invoice ${invoice.number ?? ""}`,
      reference: payment.reference ?? payment.id,
      lines: [
        { accountId: cashAccount.id, debit: String(payment.amount), credit: "0", description: "Cash / Bank" },
        { accountId: arAccount.id, debit: "0", credit: String(payment.amount), description: "Accounts Receivable" },
      ],
    }, tx);

    return entry.id;
  }

  private async notify(
    companyId: string,
    userId: string | null,
    type: string,
    title: string,
    message: string,
    link: string,
    metadata: Record<string, unknown>,
  ) {
    if (!userId) return;
    await this.deps.notifications.create({ companyId, userId, type, title, message, link, metadata });
  }
}

export function periodLabel(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function addBillingCycle(date: Date, cycle: string): Date {
  const result = new Date(date);
  if (cycle === "yearly") result.setFullYear(result.getFullYear() + 1);
  else if (cycle === "quarterly") result.setMonth(result.getMonth() + 3);
  else if (cycle === "weekly") result.setDate(result.getDate() + 7);
  else result.setMonth(result.getMonth() + 1);
  return result;
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function computeProratedDiff(oldPlan: PlanRow, newPlan: PlanRow, renewDate: Date): string {
  const cycle = oldPlan.billingCycle ?? newPlan.billingCycle ?? "monthly";
  const now = new Date();
  const periodEnd = new Date(renewDate);
  const periodStart = subtractBillingCycle(periodEnd, cycle);

  const totalMs = periodEnd.getTime() - periodStart.getTime();
  if (totalMs <= 0) return "0";
  const remainingMs = Math.max(0, periodEnd.getTime() - now.getTime());
  const fraction = Math.min(1, remainingMs / totalMs);
  return mulDecimal(subDecimal(newPlan.price, oldPlan.price), String(fraction));
}

function subtractBillingCycle(date: Date, cycle: string): Date {
  const result = new Date(date);
  if (cycle === "yearly") result.setFullYear(result.getFullYear() - 1);
  else if (cycle === "quarterly") result.setMonth(result.getMonth() - 3);
  else if (cycle === "weekly") result.setDate(result.getDate() - 7);
  else result.setMonth(result.getMonth() - 1);
  return result;
}

function toDateString(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
