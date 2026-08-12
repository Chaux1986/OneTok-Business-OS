import { describe, expect, test } from "bun:test";
import { BadRequestError, NotFoundError } from "@onetok/shared";

import { BankAccountService } from "../modules/banking/services/bank-account.service.js";

const COMPANY = "c1";
const USER = "u1";
const ID = "tx1";
const ACCOUNT = "ba1";

const ORIGINAL_LINES = [
  { accountId: "cash", debit: "500.0000", credit: "0", description: "Cash / Bank" },
  { accountId: "revenue", debit: "0", credit: "500.0000", description: "Revenue" },
];

type BankTx = {
  id: string;
  companyId: string;
  bankAccountId: string;
  number: string;
  type: string;
  amount: string;
  journalEntryId: string | null;
  reconciled: boolean;
  voidedAt: Date | null;
  voidedBy: string | null;
  voidReason: string | null;
};

function makeTx(overrides: Partial<BankTx> = {}): BankTx {
  return {
    id: ID,
    companyId: COMPANY,
    bankAccountId: ACCOUNT,
    number: "BTX-000001",
    type: "deposit",
    amount: "500.0000",
    journalEntryId: "je-original",
    reconciled: false,
    voidedAt: null,
    voidedBy: null,
    voidReason: null,
    ...overrides,
  };
}

function makeTxRepo(doc: BankTx) {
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

function makeAccountRepo() {
  const calls: Array<{ bankAccountId: string; companyId: string; delta: string; tx: unknown }> = [];
  return {
    calls,
    adjustBalance: async (bankAccountId: string, companyId: string, delta: string, tx?: unknown) => {
      calls.push({ bankAccountId, companyId, delta, tx: tx ?? null });
      return { id: bankAccountId, currentBalance: "0" };
    },
  };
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

describe("bank transaction void GL reversal", () => {
  const build = (accountRepo: unknown, txRepo: unknown, engine: unknown, journalEntryRepo: unknown) =>
    new BankAccountService(accountRepo as never, txRepo as never, {} as never, engine as never, journalEntryRepo as never);
  const buildFallback = (accountRepo: unknown, txRepo: unknown) =>
    new BankAccountService(accountRepo as never, txRepo as never, {} as never);

  test("reverses the journal entry, subtracts a deposit from the balance, and marks the transaction voided", async () => {
    const doc = makeTx();
    const txRepo = makeTxRepo(doc);
    const accountRepo = makeAccountRepo();
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
    const svc = build(accountRepo, txRepo, engine, journalEntryRepo) as { voidTransaction: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await svc.voidTransaction(ID, COMPANY, USER, "entered in error");

    expect(doc.voidedAt).not.toBeNull();
    expect(doc.voidedBy).toBe(USER);
    expect(doc.voidReason).toBe("entered in error");
    expect(engine.calls).toHaveLength(1);
    const call = engine.calls[0];
    expect(call.tx).toBe("tx");
    expect(call.data.type).toBe("bank_transaction_void");
    expect(call.data.reference).toBe("BTX-000001");
    expect(call.data.description).toContain("JE-000001");
    expect(call.data.lines).toEqual([
      { accountId: "cash", debit: "0", credit: "500.0000", description: "Cash / Bank" },
      { accountId: "revenue", debit: "500.0000", credit: "0", description: "Revenue" },
    ]);
    expect(accountRepo.calls).toEqual([
      { bankAccountId: ACCOUNT, companyId: COMPANY, delta: "-500.0000", tx: "tx" },
    ]);
  });

  test("adds a withdrawal back to the balance on void", async () => {
    const doc = makeTx({ type: "withdrawal", amount: "200.0000" });
    const txRepo = makeTxRepo(doc);
    const accountRepo = makeAccountRepo();
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
    const svc = build(accountRepo, txRepo, engine, journalEntryRepo) as { voidTransaction: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await svc.voidTransaction(ID, COMPANY, USER);

    expect(accountRepo.calls).toEqual([
      { bankAccountId: ACCOUNT, companyId: COMPANY, delta: "200.0000", tx: "tx" },
    ]);
  });

  test("restores the balance without a GL reversal when there is no journal entry", async () => {
    const doc = makeTx({ journalEntryId: null });
    const txRepo = makeTxRepo(doc);
    const accountRepo = makeAccountRepo();
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
    const svc = build(accountRepo, txRepo, engine, journalEntryRepo) as { voidTransaction: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await svc.voidTransaction(ID, COMPANY, USER, "manual");

    expect(engine.calls).toHaveLength(0);
    expect(doc.voidedAt).not.toBeNull();
    expect(accountRepo.calls).toHaveLength(1);
  });

  test("rejects when already voided", async () => {
    const doc = makeTx({ voidedAt: new Date() });
    const txRepo = makeTxRepo(doc);
    const accountRepo = makeAccountRepo();
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
    const svc = build(accountRepo, txRepo, engine, journalEntryRepo) as { voidTransaction: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await expect(svc.voidTransaction(ID, COMPANY, USER, "oops")).rejects.toBeInstanceOf(BadRequestError);
    expect(engine.calls).toHaveLength(0);
    expect(accountRepo.calls).toHaveLength(0);
  });

  test("rejects a reconciled bank transaction", async () => {
    const doc = makeTx({ reconciled: true });
    const txRepo = makeTxRepo(doc);
    const accountRepo = makeAccountRepo();
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
    const svc = build(accountRepo, txRepo, engine, journalEntryRepo) as { voidTransaction: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await expect(svc.voidTransaction(ID, COMPANY, USER, "oops")).rejects.toThrow("reconciled");
    expect(engine.calls).toHaveLength(0);
    expect(accountRepo.calls).toHaveLength(0);
  });

  test("rejects when the original journal entry is not posted", async () => {
    const doc = makeTx();
    const txRepo = makeTxRepo(doc);
    const accountRepo = makeAccountRepo();
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "draft" }, ORIGINAL_LINES);
    const svc = build(accountRepo, txRepo, engine, journalEntryRepo) as { voidTransaction: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await expect(svc.voidTransaction(ID, COMPANY, USER, "oops")).rejects.toThrow("not posted");
    expect(engine.calls).toHaveLength(0);
    expect(doc.voidedAt).toBeNull();
  });

  test("rejects when the original journal entry is missing", async () => {
    const doc = makeTx();
    const txRepo = makeTxRepo(doc);
    const accountRepo = makeAccountRepo();
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo(null, ORIGINAL_LINES);
    const svc = build(accountRepo, txRepo, engine, journalEntryRepo) as { voidTransaction: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await expect(svc.voidTransaction(ID, COMPANY, USER, "oops")).rejects.toBeInstanceOf(NotFoundError);
    expect(engine.calls).toHaveLength(0);
  });

  test("falls back to restoring the balance and marking voided without engine dependencies", async () => {
    const doc = makeTx();
    const txRepo = makeTxRepo(doc);
    const accountRepo = makeAccountRepo();
    const svc = buildFallback(accountRepo, txRepo) as { voidTransaction: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await svc.voidTransaction(ID, COMPANY, USER, "manual");

    expect(doc.voidedAt).not.toBeNull();
    expect(accountRepo.calls).toHaveLength(1);

    doc.voidedAt = new Date();
    await expect(svc.voidTransaction(ID, COMPANY, USER, "again")).rejects.toThrow("already voided");
  });

  test("rejects a transaction from another company", async () => {
    const doc = makeTx({ companyId: "other" });
    const txRepo = makeTxRepo(doc);
    const accountRepo = makeAccountRepo();
    const engine = makePostingEngine();
    const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
    const svc = build(accountRepo, txRepo, engine, journalEntryRepo) as { voidTransaction: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

    await expect(svc.voidTransaction(ID, COMPANY, USER, "oops")).rejects.toBeInstanceOf(NotFoundError);
    expect(engine.calls).toHaveLength(0);
    expect(accountRepo.calls).toHaveLength(0);
  });
});
