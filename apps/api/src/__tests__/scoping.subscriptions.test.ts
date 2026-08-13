import { describe, expect, test } from "bun:test";
import { NotFoundError } from "@onetok/shared";
import { SubscriptionService } from "../modules/subscriptions/services/subscription.service.js";
import { UsageRecordService } from "../modules/subscriptions/services/usage.service.js";
import { PaymentService } from "../modules/subscriptions/services/payment.service.js";
import { BillingInvoiceService } from "../modules/subscriptions/services/invoice.service.js";
import type { SubscriptionRepository } from "../modules/subscriptions/repositories/subscription.repository.js";
import type { UsageRecordRepository } from "../modules/subscriptions/repositories/usage.repository.js";
import type { PaymentRepository } from "../modules/subscriptions/repositories/payment.repository.js";
import type { BillingInvoiceRepository } from "../modules/subscriptions/repositories/invoice.repository.js";

const COMPANY = "c1";
const OTHER_COMPANY = "c2";
const PLAN = "plan-1";
const SUBSCRIPTION = "sub-1";
const INVOICE = "inv-1";

const subscriptionRow = (companyId: string) => ({
  id: SUBSCRIPTION,
  companyId,
  planId: PLAN,
  status: "active",
  startedAt: null,
  endedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
});

describe("SubscriptionService (cross-tenant)", () => {
  test("listByPlan scopes the query to the caller company", async () => {
    const calls: Array<[string, string]> = [];
    const repo = {
      findByPlanIdInCompany: async (planId: string, companyId: string) => {
        calls.push([planId, companyId]);
        return [];
      },
    } as unknown as SubscriptionRepository;
    const svc = new SubscriptionService(repo);

    await svc.listByPlan(PLAN, COMPANY);
    expect(calls).toEqual([[PLAN, COMPANY]]);
  });

  test("getById rejects a subscription owned by another company", async () => {
    const repo = {
      findById: async () => subscriptionRow(OTHER_COMPANY),
    } as unknown as SubscriptionRepository;
    const svc = new SubscriptionService(repo);

    await expect(svc.getById(SUBSCRIPTION, COMPANY)).rejects.toBeInstanceOf(NotFoundError);
    const own = await svc.getById(SUBSCRIPTION, OTHER_COMPANY);
    expect(own.id).toBe(SUBSCRIPTION);
  });

  test("update rejects a subscription owned by another company", async () => {
    const repo = {
      findById: async () => subscriptionRow(OTHER_COMPANY),
    } as unknown as SubscriptionRepository;
    const svc = new SubscriptionService(repo);

    await expect(svc.update(SUBSCRIPTION, { status: "paused" }, COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("UsageRecordService (cross-tenant)", () => {
  test("listBySubscription scopes the query to the caller company", async () => {
    const calls: Array<[string, string]> = [];
    const repo = {
      findBySubscriptionIdInCompany: async (subscriptionId: string, companyId: string) => {
        calls.push([subscriptionId, companyId]);
        return [];
      },
    } as unknown as UsageRecordRepository;
    const svc = new UsageRecordService(repo);

    await svc.listBySubscription(SUBSCRIPTION, COMPANY);
    expect(calls).toEqual([[SUBSCRIPTION, COMPANY]]);
  });

  test("getById rejects a usage record owned by another company", async () => {
    const repo = {
      findById: async () => ({ id: "u-1", companyId: OTHER_COMPANY, subscriptionId: SUBSCRIPTION, metric: "api_calls", quantity: "10", period: null, recordedAt: null, createdAt: new Date(), updatedAt: new Date() }),
    } as unknown as UsageRecordRepository;
    const svc = new UsageRecordService(repo);

    await expect(svc.getById("u-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("PaymentService (cross-tenant)", () => {
  test("listByInvoice scopes the query to the caller company", async () => {
    const calls: Array<[string, string]> = [];
    const repo = {
      findByInvoiceIdInCompany: async (invoiceId: string, companyId: string) => {
        calls.push([invoiceId, companyId]);
        return [];
      },
    } as unknown as PaymentRepository;
    const svc = new PaymentService(repo);

    await svc.listByInvoice(INVOICE, COMPANY);
    expect(calls).toEqual([[INVOICE, COMPANY]]);
  });

  test("getById rejects a payment owned by another company", async () => {
    const repo = {
      findById: async () => ({ id: "p-1", companyId: OTHER_COMPANY, invoiceId: INVOICE, amount: "100.00", method: "card", reference: null, status: "paid", paidAt: null, createdAt: new Date(), updatedAt: new Date() }),
    } as unknown as PaymentRepository;
    const svc = new PaymentService(repo);

    await expect(svc.getById("p-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("BillingInvoiceService (cross-tenant)", () => {
  test("listBySubscription scopes the query to the caller company", async () => {
    const calls: Array<[string, string]> = [];
    const repo = {
      findBySubscriptionIdInCompany: async (subscriptionId: string, companyId: string) => {
        calls.push([subscriptionId, companyId]);
        return [];
      },
    } as unknown as BillingInvoiceRepository;
    const svc = new BillingInvoiceService(repo);

    await svc.listBySubscription(SUBSCRIPTION, COMPANY);
    expect(calls).toEqual([[SUBSCRIPTION, COMPANY]]);
  });

  test("getById rejects an invoice owned by another company", async () => {
    const repo = {
      findById: async () => ({ id: INVOICE, companyId: OTHER_COMPANY, subscriptionId: SUBSCRIPTION, invoiceNumber: "INV-1", totalAmount: "100.00", currency: "PGK", status: "issued", issuedAt: null, dueDate: null, paidAt: null, createdAt: new Date(), updatedAt: new Date() }),
    } as unknown as BillingInvoiceRepository;
    const svc = new BillingInvoiceService(repo);

    await expect(svc.getById(INVOICE, COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});
