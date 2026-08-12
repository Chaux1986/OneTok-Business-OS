import { describe, expect, test } from "bun:test";
import { BadRequestError, NotFoundError } from "@onetok/shared";

import { PayRunService } from "../modules/payroll/services/pay-run.service.js";

const COMPANY = "c1";
const USER = "u1";
const ID = "pr1";

const ORIGINAL_LINES = [
  { accountId: "salary", debit: "2000.0000", credit: "0", description: "Salary Expense" },
  { accountId: "netpay", debit: "0", credit: "1400.0000", description: "Net Pay Liability" },
  { accountId: "tax", debit: "0", credit: "400.0000", description: "PAYG/Tax Payable" },
  { accountId: "super", debit: "0", credit: "200.0000", description: "Superannuation Payable" },
];

type PayRunLike = {
  id: string;
  companyId: string;
  number: string;
  name: string;
  status: string;
  journalEntryId: string | null;
  voidedAt: Date | null;
  voidedBy: string | null;
  voidReason: string | null;
};

function makePayRun(overrides: Partial<PayRunLike> = {}): PayRunLike {
  return {
    id: ID,
    companyId: COMPANY,
    number: "PR-000001",
    name: "January Pay",
    status: "processed",
    journalEntryId: "je-original",
    voidedAt: null,
    voidedBy: null,
    voidReason: null,
    ...overrides,
  };
}

function makePayRunRepo(doc: PayRunLike, slipRepo: ReturnType<typeof makePaySlipRepo>) {
  return {
    findById: async () => doc,
    withTransaction: async (fn: (tx: unknown) => Promise<unknown>) => fn("tx"),
    markVoided: async (id: string, data: { voidedBy: string; voidReason: string | null }) => {
      if (doc.voidedAt) return null;
      doc.status = "voided";
      doc.voidedAt = new Date();
      doc.voidedBy = data.voidedBy;
      doc.voidReason = data.voidReason;
      return doc;
    },
  };
}

function makePaySlipRepo() {
  const calls: Array<{ payRunId: string; data: { voidedBy: string; voidReason: string | null }; tx: unknown }> = [];
  return {
    calls,
    findByPayRunId: async () => [],
    findLinesByPaySlipId: async () => [],
    markVoidedByPayRun: async (payRunId: string, data: { voidedBy: string; voidReason: string | null }, tx?: unknown) => {
      calls.push({ payRunId, data, tx: tx ?? null });
      return [];
    },
  };
}

function makeEmployeeRepo() {
  return { findById: async () => null };
}

function makeJournalEntryRepo(entry: Record<string, unknown> | null, lines: Array<Record<string, unknown>>) {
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

describe("pay run void GL reversal", () => {
  const build = (payRunRepo: unknown, slipRepo: unknown, employeeRepo: unknown, engine: unknown, journalEntryRepo: unknown) =>
    new PayRunService(payRunRepo as never, slipRepo as never, employeeRepo as never, undefined, engine as never, journalEntryRepo as never);
  const buildFallback = (payRunRepo: unknown, slipRepo: unknown, employeeRepo: unknown) =>
    new PayRunService(payRunRepo as never, slipRepo as never, employeeRepo as never);

  test("reverses the journal entry and marks the pay run and payslips voided", async () => {
    const doc = makePayRun();
    const slipRepo = makePaySlipRepo();
    const payRunRepo = makePayRunRepo(doc, slipRepo);
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
    const svc = build(payRunRepo, slipRepo, makeEmployeeRepo(), engine, journalEntryRepo) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await svc.void(ID, COMPANY, USER, "wrong pay run");

    expect(doc.status).toBe("voided");
    expect(doc.voidedAt).not.toBeNull();
    expect(doc.voidedBy).toBe(USER);
    expect(doc.voidReason).toBe("wrong pay run");
    expect(engine.calls).toHaveLength(1);
    const call = engine.calls[0];
    expect(call.tx).toBe("tx");
    expect(call.data.type).toBe("payroll_void");
    expect(call.data.reference).toBe("PR-000001");
    expect(call.data.description).toContain("JE-000001");
    expect(call.data.lines).toEqual([
      { accountId: "salary", debit: "0", credit: "2000.0000", description: "Salary Expense" },
      { accountId: "netpay", debit: "1400.0000", credit: "0", description: "Net Pay Liability" },
      { accountId: "tax", debit: "400.0000", credit: "0", description: "PAYG/Tax Payable" },
      { accountId: "super", debit: "200.0000", credit: "0", description: "Superannuation Payable" },
    ]);
    expect(slipRepo.calls).toEqual([
      { payRunId: ID, data: { voidedBy: USER, voidReason: "wrong pay run" }, tx: "tx" },
    ]);
  });

  test("voids without reversal when the pay run has no journal entry", async () => {
    const doc = makePayRun({ journalEntryId: null });
    const slipRepo = makePaySlipRepo();
    const payRunRepo = makePayRunRepo(doc, slipRepo);
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
    const svc = build(payRunRepo, slipRepo, makeEmployeeRepo(), engine, journalEntryRepo) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await svc.void(ID, COMPANY, USER, "entered in error");

    expect(engine.calls).toHaveLength(0);
    expect(doc.voidedAt).not.toBeNull();
    expect(slipRepo.calls).toHaveLength(1);
  });

  test("rejects when already voided", async () => {
    const doc = makePayRun({ voidedAt: new Date() });
    const slipRepo = makePaySlipRepo();
    const payRunRepo = makePayRunRepo(doc, slipRepo);
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
    const svc = build(payRunRepo, slipRepo, makeEmployeeRepo(), engine, journalEntryRepo) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await expect(svc.void(ID, COMPANY, USER, "oops")).rejects.toBeInstanceOf(BadRequestError);
    expect(engine.calls).toHaveLength(0);
  });

  test("rejects when the original journal entry is not posted", async () => {
    const doc = makePayRun();
    const slipRepo = makePaySlipRepo();
    const payRunRepo = makePayRunRepo(doc, slipRepo);
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "draft" }, ORIGINAL_LINES);
    const svc = build(payRunRepo, slipRepo, makeEmployeeRepo(), engine, journalEntryRepo) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await expect(svc.void(ID, COMPANY, USER, "oops")).rejects.toThrow("not posted");
    expect(engine.calls).toHaveLength(0);
    expect(doc.voidedAt).toBeNull();
  });

  test("rejects when the original journal entry is missing", async () => {
    const doc = makePayRun();
    const slipRepo = makePaySlipRepo();
    const payRunRepo = makePayRunRepo(doc, slipRepo);
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo(null, ORIGINAL_LINES);
    const svc = build(payRunRepo, slipRepo, makeEmployeeRepo(), engine, journalEntryRepo) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await expect(svc.void(ID, COMPANY, USER, "oops")).rejects.toBeInstanceOf(NotFoundError);
    expect(engine.calls).toHaveLength(0);
  });

  test("falls back to marking voided without engine dependencies", async () => {
    const doc = makePayRun();
    const slipRepo = makePaySlipRepo();
    const payRunRepo = makePayRunRepo(doc, slipRepo);
    const svc = buildFallback(payRunRepo, slipRepo, makeEmployeeRepo()) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await svc.void(ID, COMPANY, USER, "manual");

    expect(doc.voidedAt).not.toBeNull();
    expect(slipRepo.calls).toHaveLength(1);

    doc.voidedAt = new Date();
    await expect(svc.void(ID, COMPANY, USER, "again")).rejects.toThrow("already voided");
  });

  test("rejects a pay run from another company", async () => {
    const doc = makePayRun({ companyId: "other" });
    const slipRepo = makePaySlipRepo();
    const payRunRepo = makePayRunRepo(doc, slipRepo);
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
    const svc = build(payRunRepo, slipRepo, makeEmployeeRepo(), engine, journalEntryRepo) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await expect(svc.void(ID, COMPANY, USER, "oops")).rejects.toBeInstanceOf(NotFoundError);
    expect(engine.calls).toHaveLength(0);
  });
});
