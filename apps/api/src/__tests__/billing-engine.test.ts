import { describe, expect, test } from "bun:test";
import { BadRequestError, NotFoundError } from "@onetok/shared";
import { BillingEngineService } from "../modules/subscriptions/services/billing-engine.service.js";
import type { SubscriptionRepository } from "../modules/subscriptions/repositories/subscription.repository.js";
import type { SubscriptionPlanRepository } from "../modules/subscriptions/repositories/plan.repository.js";
import type { BillingInvoiceRepository } from "../modules/subscriptions/repositories/invoice.repository.js";
import type { BillingInvoiceLineRepository } from "../modules/subscriptions/repositories/invoice-line.repository.js";
import type { PaymentRepository } from "../modules/subscriptions/repositories/payment.repository.js";
import type { UsageRecordRepository } from "../modules/subscriptions/repositories/usage.repository.js";
import type { NotificationService } from "../modules/notifications/services/notification.service.js";

const COMPANY = "c1";
const OTHER_COMPANY = "c2";
const ACTOR = "u1";
const SUB = "sub-1";
const PLAN_STARTER = "plan-starter";
const PLAN_PRO = "plan-pro";
const INVOICE = "inv-1";

const planRow = (id: string, price: string, billingCycle = "monthly") => ({
  id,
  name: id,
  code: id,
  description: null,
  price,
  currency: "PGK",
  billingCycle,
  features: null,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
});

const subRow = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: SUB,
  companyId: COMPANY,
  planId: PLAN_STARTER,
  status: "active",
  startDate: new Date(),
  renewDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
  cancelDate: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

const invoiceRow = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: INVOICE,
  companyId: COMPANY,
  subscriptionId: SUB,
  number: "INV-202608-0001",
  billingPeriod: "2026-08",
  amount: "100.0000",
  status: "pending",
  dueDate: "2026-09-01",
  issuedDate: "2026-08-18",
  paidAt: null,
  createdAt: new Date(),
  ...overrides,
});

const lineRow = (invoiceId: string, description: string, amount: string, overrides: Partial<Record<string, unknown>> = {}) => ({
  id: `line-${invoiceId}`,
  companyId: COMPANY,
  invoiceId,
  subscriptionId: SUB,
  description,
  quantity: "1",
  unitPrice: amount,
  amount,
  createdAt: new Date(),
  ...overrides,
});

const usageRow = (metric: string, quantity: string, period: string) => ({
  id: `u-${metric}-${period}`,
  companyId: COMPANY,
  subscriptionId: SUB,
  metric,
  quantity,
  period,
  recordedAt: new Date(),
  createdAt: new Date(),
});

interface FakeState {
  subscriptions: Map<string, ReturnType<typeof subRow>>;
  plans: Map<string, ReturnType<typeof planRow>>;
  invoices: Map<string, ReturnType<typeof invoiceRow>>;
  lines: ReturnType<typeof lineRow>[];
  payments: Array<Record<string, unknown>>;
  usage: ReturnType<typeof usageRow>[];
  notifications: Array<Record<string, unknown>>;
}

function buildEngine(state: FakeState) {
  const subscriptions = {
    findById: async (id: string) => state.subscriptions.get(id) ?? null,
    update: async (id: string, data: Record<string, unknown>) => {
      const existing = state.subscriptions.get(id);
      if (!existing) return null;
      const updated = { ...existing, ...data } as ReturnType<typeof subRow>;
      state.subscriptions.set(id, updated);
      return updated;
    },
  } as unknown as SubscriptionRepository;

  const plans = {
    findById: async (id: string) => state.plans.get(id) ?? null,
  } as unknown as SubscriptionPlanRepository;

  const invoices = {
    findById: async (id: string) => state.invoices.get(id) ?? null,
    findBySubscriptionIdInPeriod: async (subscriptionId: string, period: string) =>
      [...state.invoices.values()].find((i) => i.subscriptionId === subscriptionId && i.billingPeriod === period) ?? null,
    countByCompanyId: async (companyId: string) => [...state.invoices.values()].filter((i) => i.companyId === companyId).length,
    create: async (data: Record<string, unknown>) => {
      const row = invoiceRow(data as never);
      row.id = `inv-${state.invoices.size + 1}`;
      state.invoices.set(row.id, row);
      return row;
    },
    update: async (id: string, data: Record<string, unknown>) => {
      const existing = state.invoices.get(id);
      if (!existing) return null;
      const updated = { ...existing, ...data } as ReturnType<typeof invoiceRow>;
      state.invoices.set(id, updated);
      return updated;
    },
  } as unknown as BillingInvoiceRepository;

  const invoiceLines = {
    findByInvoiceIdInCompany: async (invoiceId: string, companyId: string) =>
      state.lines.filter((l) => l.invoiceId === invoiceId && l.companyId === companyId),
    create: async (data: Record<string, unknown>) => {
      const row = lineRow(String(data.invoiceId), String(data.description), String(data.amount), data as never);
      state.lines.push(row);
      return row;
    },
  } as unknown as BillingInvoiceLineRepository;

  const payments = {
    create: async (data: Record<string, unknown>) => {
      const payment = { id: `pay-${state.payments.length + 1}`, ...data };
      state.payments.push(payment);
      return payment;
    },
    sumCompletedByInvoiceId: async (invoiceId: string) => {
      const total = state.payments
        .filter((p) => p.invoiceId === invoiceId && p.status === "completed")
        .reduce((sum, p) => sum + Number(p.amount), 0);
      return total.toFixed(4);
    },
  } as unknown as PaymentRepository;

  const usage = {
    findBySubscriptionIdInCompany: async (subscriptionId: string, companyId: string) =>
      state.usage.filter((u) => u.subscriptionId === subscriptionId && u.companyId === companyId),
  } as unknown as UsageRecordRepository;

  const notifications = {
    create: async (data: Record<string, unknown>) => {
      state.notifications.push(data);
      return data;
    },
  } as unknown as NotificationService;

  return new BillingEngineService({ subscriptions, plans, invoices, invoiceLines, payments, usage, notifications });
}

function baseState(): FakeState {
  return {
    subscriptions: new Map([[SUB, subRow()]]),
    plans: new Map([
      [PLAN_STARTER, planRow(PLAN_STARTER, "100.0000")],
      [PLAN_PRO, planRow(PLAN_PRO, "160.0000")],
    ]),
    invoices: new Map(),
    lines: [],
    payments: [],
    usage: [],
    notifications: [],
  };
}

describe("BillingEngineService.generateInvoice", () => {
  test("creates an invoice with line item, number, period and due date", async () => {
    const state = baseState();
    const engine = buildEngine(state);

    const result = await engine.generateInvoice(SUB, COMPANY, ACTOR);

    expect(result.existing).toBe(false);
    const invoice = state.invoices.get(result.invoice.id)!;
    expect(invoice.amount).toBe("100.0000");
    expect(invoice.status).toBe("pending");
    expect(invoice.billingPeriod).toMatch(/^\d{4}-\d{2}$/);
    expect(invoice.number).toMatch(/^INV-\d{6}-0001$/);
    expect(invoice.issuedDate).toBeDefined();
    expect(result.lines).toHaveLength(1);
    expect(result.lines[0]!.amount).toBe("100.0000");
    expect(state.notifications.length).toBe(1);
  });

  test("is idempotent for the same subscription and period", async () => {
    const state = baseState();
    const engine = buildEngine(state);

    const first = await engine.generateInvoice(SUB, COMPANY, ACTOR);
    const second = await engine.generateInvoice(SUB, COMPANY, ACTOR, { period: first.invoice.billingPeriod! });

    expect(second.existing).toBe(true);
    expect(second.invoice.id).toBe(first.invoice.id);
    expect(state.invoices.size).toBe(1);
  });

  test("rejects a subscription owned by another company", async () => {
    const state = baseState();
    const engine = buildEngine(state);

    await expect(engine.generateInvoice(SUB, OTHER_COMPANY, ACTOR)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("rejects a subscription without a plan", async () => {
    const state = baseState();
    state.subscriptions.set(SUB, subRow({ planId: null }));
    const engine = buildEngine(state);

    await expect(engine.generateInvoice(SUB, COMPANY, ACTOR)).rejects.toBeInstanceOf(BadRequestError);
  });

  test("rejects a cancelled subscription", async () => {
    const state = baseState();
    state.subscriptions.set(SUB, subRow({ status: "cancelled" }));
    const engine = buildEngine(state);

    await expect(engine.generateInvoice(SUB, COMPANY, ACTOR)).rejects.toBeInstanceOf(BadRequestError);
  });
});

describe("BillingEngineService.renew", () => {
  test("advances renew date and issues an invoice for the anchor period", async () => {
    const state = baseState();
    const anchor = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
    state.subscriptions.set(SUB, subRow({ renewDate: anchor }));
    const engine = buildEngine(state);

    const result = await engine.renew(SUB, COMPANY, ACTOR);

    const next = new Date(anchor);
    next.setMonth(next.getMonth() + 1);
    expect(result.subscription.renewDate?.getTime()).toBeCloseTo(next.getTime(), -3);
    expect(result.invoice.billingPeriod).toMatch(/^\d{4}-\d{2}$/);
    expect(state.invoices.size).toBe(1);
  });

  test("rejects a non-active subscription", async () => {
    const state = baseState();
    state.subscriptions.set(SUB, subRow({ status: "paused" }));
    const engine = buildEngine(state);

    await expect(engine.renew(SUB, COMPANY, ACTOR)).rejects.toBeInstanceOf(BadRequestError);
  });
});

describe("BillingEngineService.changePlan", () => {
  test("same plan is a no-op without an adjustment invoice", async () => {
    const state = baseState();
    const engine = buildEngine(state);

    const result = await engine.changePlan(SUB, PLAN_STARTER, COMPANY, ACTOR);

    expect(result.adjustmentInvoice).toBeNull();
    expect(result.subscription.planId).toBe(PLAN_STARTER);
  });

  test("upgrade issues a positive prorated adjustment", async () => {
    const state = baseState();
    const engine = buildEngine(state);

    const result = await engine.changePlan(SUB, PLAN_PRO, COMPANY, ACTOR);

    expect(result.subscription.planId).toBe(PLAN_PRO);
    expect(result.adjustmentInvoice).not.toBeNull();
    expect(Number(result.adjustmentInvoice!.amount)).toBeGreaterThan(0);
    expect(Number(result.adjustmentInvoice!.amount)).toBeLessThan(60);
    const line = state.lines.find((l) => l.invoiceId === result.adjustmentInvoice!.id);
    expect(line).toBeDefined();
    expect(line!.description).toContain("Plan change proration");
  });

  test("downgrade issues a negative adjustment", async () => {
    const state = baseState();
    state.subscriptions.set(SUB, subRow({ planId: PLAN_PRO }));
    const engine = buildEngine(state);

    const result = await engine.changePlan(SUB, PLAN_STARTER, COMPANY, ACTOR);

    expect(Number(result.adjustmentInvoice!.amount)).toBeLessThan(0);
  });

  test("rejects a cross-company subscription", async () => {
    const state = baseState();
    const engine = buildEngine(state);

    await expect(engine.changePlan(SUB, PLAN_PRO, OTHER_COMPANY, ACTOR)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("rejects an inactive target plan", async () => {
    const state = baseState();
    state.plans.set(PLAN_PRO, { ...planRow(PLAN_PRO, "160.0000"), isActive: false });
    const engine = buildEngine(state);

    await expect(engine.changePlan(SUB, PLAN_PRO, COMPANY, ACTOR)).rejects.toBeInstanceOf(BadRequestError);
  });
});

describe("BillingEngineService.recordPayment", () => {
  test("full payment marks the invoice paid", async () => {
    const state = baseState();
    state.invoices.set(INVOICE, invoiceRow());
    const engine = buildEngine(state);

    const result = await engine.recordPayment(INVOICE, COMPANY, ACTOR, { amount: "100.0000", method: "card", reference: "r1" });

    expect(result.payment.status).toBe("completed");
    expect(result.invoice.status).toBe("paid");
    expect(result.invoice.paidAt).not.toBeNull();
    expect(result.outstanding).toBe("0.0000");
    expect(state.payments).toHaveLength(1);
  });

  test("partial payment leaves the invoice pending with outstanding balance", async () => {
    const state = baseState();
    state.invoices.set(INVOICE, invoiceRow());
    const engine = buildEngine(state);

    const result = await engine.recordPayment(INVOICE, COMPANY, ACTOR, { amount: "40.0000" });

    expect(result.invoice.status).toBe("pending");
    expect(result.outstanding).toBe("60.0000");
  });

  test("rejects a zero payment amount", async () => {
    const state = baseState();
    state.invoices.set(INVOICE, invoiceRow());
    const engine = buildEngine(state);

    await expect(engine.recordPayment(INVOICE, COMPANY, ACTOR, { amount: "0" })).rejects.toBeInstanceOf(BadRequestError);
  });

  test("rejects paying a voided invoice", async () => {
    const state = baseState();
    state.invoices.set(INVOICE, invoiceRow({ status: "voided" }));
    const engine = buildEngine(state);

    await expect(engine.recordPayment(INVOICE, COMPANY, ACTOR, { amount: "100.0000" })).rejects.toBeInstanceOf(BadRequestError);
  });

  test("rejects a cross-company invoice", async () => {
    const state = baseState();
    state.invoices.set(INVOICE, invoiceRow({ companyId: OTHER_COMPANY }));
    const engine = buildEngine(state);

    await expect(engine.recordPayment(INVOICE, COMPANY, ACTOR, { amount: "100.0000" })).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("BillingEngineService.cancelSubscription", () => {
  test("sets status cancelled and cancel date", async () => {
    const state = baseState();
    const engine = buildEngine(state);

    const result = await engine.cancelSubscription(SUB, COMPANY, ACTOR, "no longer needed");

    expect(result.status).toBe("cancelled");
    expect(result.cancelDate).not.toBeNull();
  });

  test("rejects an already-cancelled subscription", async () => {
    const state = baseState();
    state.subscriptions.set(SUB, subRow({ status: "cancelled", cancelDate: new Date() }));
    const engine = buildEngine(state);

    await expect(engine.cancelSubscription(SUB, COMPANY, ACTOR)).rejects.toBeInstanceOf(BadRequestError);
  });

  test("rejects a cross-company subscription", async () => {
    const state = baseState();
    const engine = buildEngine(state);

    await expect(engine.cancelSubscription(SUB, OTHER_COMPANY, ACTOR)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("BillingEngineService.usageSummary", () => {
  test("aggregates usage per metric for a period", async () => {
    const state = baseState();
    state.usage = [
      usageRow("seats", "10.0000", "2026-08"),
      usageRow("seats", "2.0000", "2026-08"),
      usageRow("storage_gb", "50.0000", "2026-08"),
      usageRow("seats", "5.0000", "2026-07"),
    ];
    const engine = buildEngine(state);

    const summary = await engine.usageSummary(SUB, COMPANY, "2026-08");

    const seats = summary.metrics.find((m) => m.metric === "seats");
    const storage = summary.metrics.find((m) => m.metric === "storage_gb");
    expect(seats?.total).toBe("12.0000");
    expect(storage?.total).toBe("50.0000");
    expect(summary.metrics).toHaveLength(2);
  });

  test("rejects a cross-company subscription", async () => {
    const state = baseState();
    const engine = buildEngine(state);

    await expect(engine.usageSummary(SUB, OTHER_COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("BillingEngineService.invoiceLines", () => {
  test("returns lines for an owned invoice", async () => {
    const state = baseState();
    state.invoices.set(INVOICE, invoiceRow());
    state.lines.push(lineRow(INVOICE, "Starter - 2026-08", "100.0000"));
    const engine = buildEngine(state);

    const lines = await engine.invoiceLines(INVOICE, COMPANY);

    expect(lines).toHaveLength(1);
    expect(lines[0]!.amount).toBe("100.0000");
  });

  test("rejects a cross-company invoice", async () => {
    const state = baseState();
    state.invoices.set(INVOICE, invoiceRow({ companyId: OTHER_COMPANY }));
    const engine = buildEngine(state);

    await expect(engine.invoiceLines(INVOICE, COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});
