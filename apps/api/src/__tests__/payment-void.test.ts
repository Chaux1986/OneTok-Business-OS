import { describe, expect, test } from "bun:test";
import { BadRequestError, NotFoundError } from "@onetok/shared";

import { ReceiptService } from "../modules/sales/services/receipt.service.js";
import { SupplierPaymentService } from "../modules/purchasing/services/supplier-payment.service.js";

const COMPANY = "c1";
const USER = "u1";
const ID = "d1";

const ORIGINAL_LINES = [
  { accountId: "cash", debit: "1000.0000", credit: "0", description: "Cash / Bank" },
  { accountId: "balance", debit: "0", credit: "1000.0000", description: "Balance" },
];

type PaymentDoc = {
  id: string;
  companyId: string;
  number: string;
  invoiceId: string | null;
  billId: string | null;
  amount: string;
  journalEntryId: string | null;
  voidedAt: Date | null;
  voidedBy: string | null;
  voidReason: string | null;
};

function makeDoc(overrides: Partial<PaymentDoc> = {}): PaymentDoc {
  return {
    id: ID,
    companyId: COMPANY,
    number: "DOC-001",
    invoiceId: "inv-1",
    billId: "bill-1",
    amount: "1000.0000",
    journalEntryId: "je-original",
    voidedAt: null,
    voidedBy: null,
    voidReason: null,
    ...overrides,
  };
}

function makeRepo(doc: PaymentDoc) {
  return {
    findById: async () => doc,
    withTransaction: async (fn: (tx: unknown) => Promise<unknown>) => fn("tx"),
    markVoided: async (id: string, data: { voidedBy: string; voidReason: string | null }) => {
      if (doc.voidedAt) return null;
      doc.voidedAt = new Date();
      doc.voidedBy = data.voidedBy;
      doc.voidReason = data.voidReason;
      return doc;
    },
  };
}

function makeJournalEntryRepo(entry: Record<string, unknown>, lines: Array<Record<string, unknown>>) {
  return {
    findById: async () => entry,
    findLinesByEntryId: async () => lines,
  };
}

function makePostingEngine() {
  const calls: Array<{ data: any; tx: unknown }> = [];
  return {
    calls,
    createAndPost: async (data: any, tx: unknown) => {
      calls.push({ data, tx });
      return { id: "je-reversal", ...data };
    },
  };
}

describe("receipt void GL reversal", () => {
  const build = (repo: unknown, engine: unknown, journalEntryRepo: unknown, invoiceRepo: unknown) =>
    new ReceiptService(repo as never, {} as never, invoiceRepo as never, undefined, engine as never, journalEntryRepo as never);
  const buildFallback = (repo: unknown, invoiceRepo: unknown) =>
    new ReceiptService(repo as never, {} as never, invoiceRepo as never);

  test("reverses the journal entry, the invoice payment write-back, and marks the receipt voided", async () => {
    const doc = makeDoc();
    const repo = makeRepo(doc);
    const invoiceRepo = { reversePayment: async () => ({ id: "inv-1", amountPaid: "0", status: "posted" }) };
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
    const svc = build(repo, engine, journalEntryRepo, invoiceRepo) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await svc.void(ID, COMPANY, USER, "wrong amount");

    expect(doc.voidedAt).not.toBeNull();
    expect(doc.voidedBy).toBe(USER);
    expect(doc.voidReason).toBe("wrong amount");
    expect(engine.calls).toHaveLength(1);
    const call = engine.calls[0];
    expect(call.tx).toBe("tx");
    expect(call.data.type).toBe("receipt_void");
    expect(call.data.reference).toBe("DOC-001");
    expect(call.data.description).toContain("JE-000001");
    expect(call.data.lines).toEqual([
      { accountId: "cash", debit: "0", credit: "1000.0000", description: "Cash / Bank" },
      { accountId: "balance", debit: "1000.0000", credit: "0", description: "Balance" },
    ]);
  });

  test("reverses the invoice payment write-back within the same transaction", async () => {
    const doc = makeDoc();
    const repo = makeRepo(doc);
    const calls: Array<{ id: string; companyId: string; amount: string; tx: unknown }> = [];
    const invoiceRepo = {
      reversePayment: async (id: string, companyId: string, amount: string, tx: unknown) => {
        calls.push({ id, companyId, amount, tx });
        return { id };
      },
    };
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
    const svc = build(repo, engine, journalEntryRepo, invoiceRepo) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await svc.void(ID, COMPANY, USER);

    expect(calls).toEqual([{ id: "inv-1", companyId: COMPANY, amount: "1000.0000", tx: "tx" }]);
  });

  test("skips the invoice write-back when the receipt has no invoice", async () => {
    const doc = makeDoc({ invoiceId: null });
    const repo = makeRepo(doc);
    const calls: unknown[] = [];
    const invoiceRepo = { reversePayment: async (...args: unknown[]) => calls.push(args) };
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
    const svc = build(repo, engine, journalEntryRepo, invoiceRepo) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await svc.void(ID, COMPANY, USER);
    expect(calls).toHaveLength(0);
    expect(doc.voidedAt).not.toBeNull();
  });

  test("rejects when already voided", async () => {
    const doc = makeDoc({ voidedAt: new Date() });
    const repo = makeRepo(doc);
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
    const svc = build(repo, engine, journalEntryRepo, { reversePayment: async () => ({}) }) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await expect(svc.void(ID, COMPANY, USER, "oops")).rejects.toBeInstanceOf(BadRequestError);
    expect(engine.calls).toHaveLength(0);
  });

  test("rejects a receipt with no journal entry", async () => {
    const doc = makeDoc({ journalEntryId: null });
    const repo = makeRepo(doc);
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
    const svc = build(repo, engine, journalEntryRepo, { reversePayment: async () => ({}) }) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await expect(svc.void(ID, COMPANY, USER, "oops")).rejects.toThrow("no journal entry");
    expect(engine.calls).toHaveLength(0);
  });

  test("rejects when the original journal entry is not posted", async () => {
    const doc = makeDoc();
    const repo = makeRepo(doc);
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "draft" }, ORIGINAL_LINES);
    const svc = build(repo, engine, journalEntryRepo, { reversePayment: async () => ({}) }) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await expect(svc.void(ID, COMPANY, USER, "oops")).rejects.toThrow("not posted");
    expect(engine.calls).toHaveLength(0);
    expect(doc.voidedAt).toBeNull();
  });

  test("falls back to marking voided without engine dependencies", async () => {
    const doc = makeDoc();
    const repo = makeRepo(doc);
    const svc = buildFallback(repo, { reversePayment: async () => ({}) }) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await svc.void(ID, COMPANY, USER, "manual");
    expect(doc.voidedAt).not.toBeNull();

    doc.voidedAt = new Date();
    await expect(svc.void(ID, COMPANY, USER, "again")).rejects.toThrow("already voided");
  });

  test("rejects a receipt from another company", async () => {
    const doc = makeDoc({ companyId: "other" });
    const repo = makeRepo(doc);
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
    const svc = build(repo, engine, journalEntryRepo, { reversePayment: async () => ({}) }) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await expect(svc.void(ID, COMPANY, USER, "oops")).rejects.toBeInstanceOf(NotFoundError);
    expect(engine.calls).toHaveLength(0);
  });
});

describe("supplier payment void GL reversal", () => {
  const build = (repo: unknown, engine: unknown, journalEntryRepo: unknown, billRepo: unknown) =>
    new SupplierPaymentService(repo as never, {} as never, billRepo as never, undefined, engine as never, journalEntryRepo as never);
  const buildFallback = (repo: unknown, billRepo: unknown) =>
    new SupplierPaymentService(repo as never, {} as never, billRepo as never);

  test("reverses the journal entry, the bill payment write-back, and marks the payment voided", async () => {
    const doc = makeDoc();
    const repo = makeRepo(doc);
    const billRepo = { reversePayment: async () => ({ id: "bill-1", amountPaid: "0", status: "posted" }) };
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
    const svc = build(repo, engine, journalEntryRepo, billRepo) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await svc.void(ID, COMPANY, USER, "duplicate payment");

    expect(doc.voidedAt).not.toBeNull();
    expect(doc.voidedBy).toBe(USER);
    expect(doc.voidReason).toBe("duplicate payment");
    expect(engine.calls).toHaveLength(1);
    const call = engine.calls[0];
    expect(call.tx).toBe("tx");
    expect(call.data.type).toBe("supplier_payment_void");
    expect(call.data.reference).toBe("DOC-001");
    expect(call.data.description).toContain("JE-000001");
    expect(call.data.lines).toEqual([
      { accountId: "cash", debit: "0", credit: "1000.0000", description: "Cash / Bank" },
      { accountId: "balance", debit: "1000.0000", credit: "0", description: "Balance" },
    ]);
  });

  test("reverses the bill payment write-back within the same transaction", async () => {
    const doc = makeDoc();
    const repo = makeRepo(doc);
    const calls: Array<{ id: string; companyId: string; amount: string; tx: unknown }> = [];
    const billRepo = {
      reversePayment: async (id: string, companyId: string, amount: string, tx: unknown) => {
        calls.push({ id, companyId, amount, tx });
        return { id };
      },
    };
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
    const svc = build(repo, engine, journalEntryRepo, billRepo) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await svc.void(ID, COMPANY, USER);

    expect(calls).toEqual([{ id: "bill-1", companyId: COMPANY, amount: "1000.0000", tx: "tx" }]);
  });

  test("skips the bill write-back when the payment has no bill", async () => {
    const doc = makeDoc({ billId: null });
    const repo = makeRepo(doc);
    const calls: unknown[] = [];
    const billRepo = { reversePayment: async (...args: unknown[]) => calls.push(args) };
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
    const svc = build(repo, engine, journalEntryRepo, billRepo) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await svc.void(ID, COMPANY, USER);
    expect(calls).toHaveLength(0);
    expect(doc.voidedAt).not.toBeNull();
  });

  test("rejects when already voided", async () => {
    const doc = makeDoc({ voidedAt: new Date() });
    const repo = makeRepo(doc);
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
    const svc = build(repo, engine, journalEntryRepo, { reversePayment: async () => ({}) }) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await expect(svc.void(ID, COMPANY, USER, "oops")).rejects.toBeInstanceOf(BadRequestError);
    expect(engine.calls).toHaveLength(0);
  });

  test("rejects a payment with no journal entry", async () => {
    const doc = makeDoc({ journalEntryId: null });
    const repo = makeRepo(doc);
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
    const svc = build(repo, engine, journalEntryRepo, { reversePayment: async () => ({}) }) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await expect(svc.void(ID, COMPANY, USER, "oops")).rejects.toThrow("no journal entry");
    expect(engine.calls).toHaveLength(0);
  });

  test("falls back to marking voided without engine dependencies", async () => {
    const doc = makeDoc();
    const repo = makeRepo(doc);
    const svc = buildFallback(repo, { reversePayment: async () => ({}) }) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await svc.void(ID, COMPANY, USER, "manual");
    expect(doc.voidedAt).not.toBeNull();
  });

  test("rejects a payment from another company", async () => {
    const doc = makeDoc({ companyId: "other" });
    const repo = makeRepo(doc);
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
    const svc = build(repo, engine, journalEntryRepo, { reversePayment: async () => ({}) }) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await expect(svc.void(ID, COMPANY, USER, "oops")).rejects.toBeInstanceOf(NotFoundError);
    expect(engine.calls).toHaveLength(0);
  });
});
