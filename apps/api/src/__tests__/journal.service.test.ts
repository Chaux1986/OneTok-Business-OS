import { describe, expect, test } from "bun:test";

import { BadRequestError, NotFoundError } from "@onetok/shared";

import { JournalService } from "../modules/accounting/services/journal.service.js";
import { PostingEngineService } from "../modules/accounting/services/posting-engine.service.js";
import type { JournalEntryRepository } from "../modules/accounting/repositories/journal-entry.repository.js";
import type { AccountRepository } from "../modules/accounting/repositories/account.repository.js";
import type { AccountingPeriodRepository } from "../modules/accounting/repositories/accounting-period.repository.js";
import type { AccountBalanceRepository } from "../modules/accounting/repositories/account-balance.repository.js";

const COMPANY = "c1";
const OTHER_COMPANY = "c2";
const USER = "u1";

type Entry = {
  id: string;
  companyId: string;
  periodId: string | null;
  number: string;
  date: string;
  type: string;
  status: string;
  description?: string | null;
  reference?: string | null;
  voidReason?: string | null;
  voidedBy?: string | null;
};

type Line = {
  id: string;
  journalEntryId: string;
  accountId: string;
  debit: string;
  credit: string;
};

type ApplyCall = {
  companyId: string;
  accountId: string;
  periodId: string;
  debit: string;
  credit: string;
  isDebitNormal: boolean;
};

function makeFakes() {
  const accounts = [
    { id: "a1", companyId: COMPANY, code: "1000", type: "asset", isActive: true, name: "Cash" },
    { id: "a2", companyId: COMPANY, code: "2000", type: "liability", isActive: true, name: "Payable" },
    { id: "a3", companyId: OTHER_COMPANY, code: "3000", type: "equity", isActive: true, name: "Foreign" },
    { id: "a4", companyId: COMPANY, code: "5000", type: "expense", isActive: false, name: "Inactive" },
  ];

  const periods = [
    { id: "p1", companyId: COMPANY, status: "open", startDate: "2026-01-01", endDate: "2026-12-31", name: "Open" },
    { id: "p2", companyId: COMPANY, status: "closed", startDate: "2025-01-01", endDate: "2025-12-31", name: "Closed" },
  ];

  let entrySeq = 0;
  let lineSeq = 0;

  const entries: Entry[] = [];
  const lines: Line[] = [];
  const balances = new Map<string, { periodDebit: string; periodCredit: string }>();
  const applyCalls: ApplyCall[] = [];

  const journalRepo = {
    withTransaction: async (fn: (tx: unknown) => Promise<unknown>) => fn("tx"),
    findById: async (id: string) => entries.find((e) => e.id === id) ?? null,
    findByIdInCompany: async (id: string, companyId: string) =>
      entries.find((e) => e.id === id && e.companyId === companyId) ?? null,
    findLinesByEntryId: async (entryId: string) => lines.filter((l) => l.journalEntryId === entryId),
    findByCompanyId: async () => [],
    countByCompanyId: async () => 0,
    getNextNumber: async (companyId: string, type: string) => `NO-${++entrySeq}`,
    create: async (data: Partial<Entry> & { companyId: string; type: string; number: string }) => {
      const entry: Entry = {
        id: data.id ?? `e${entrySeq}`,
        companyId: data.companyId,
        periodId: data.periodId ?? null,
        number: data.number,
        date: data.date ?? "2026-01-01",
        type: data.type,
        status: "draft",
      };
      entries.push(entry);
      return entry;
    },
    createLines: async (newLines: (Omit<Line, "id">)[]) => {
      for (const l of newLines) {
        lines.push({ ...l, id: `l${++lineSeq}` });
      }
      return [];
    },
    update: async (id: string, data: Partial<Entry>) => {
      const entry = entries.find((e) => e.id === id);
      if (entry) Object.assign(entry, data);
      return entry ?? null;
    },
    markPosted: async (id: string) => {
      const entry = entries.find((e) => e.id === id);
      if (!entry || entry.status !== "draft") return null;
      entry.status = "posted";
      return entry;
    },
    markVoided: async (id: string, userId: string, reason: string) => {
      const entry = entries.find((e) => e.id === id);
      if (!entry || entry.status !== "posted") return null;
      entry.status = "voided";
      entry.voidedBy = userId;
      entry.voidReason = reason;
      return entry;
    },
  } as unknown as JournalEntryRepository;

  const accountRepo = {
    findById: async (id: string) => accounts.find((a) => a.id === id) ?? null,
    findByIdsInCompany: async (ids: string[], companyId: string) =>
      accounts.filter((a) => ids.includes(a.id) && a.companyId === companyId),
    findByCompanyId: async (companyId: string) => accounts.filter((a) => a.companyId === companyId),
    findByCodeAndCompany: async (code: string, companyId: string) =>
      accounts.find((a) => a.code === code && a.companyId === companyId) ?? null,
    findByTypeAndCompany: async () => [],
    findChildren: async () => [],
    countByCompanyId: async () => 0,
  } as unknown as AccountRepository;

  const periodRepo = {
    findById: async (id: string) => periods.find((p) => p.id === id) ?? null,
    findByIdInCompany: async (id: string, companyId: string) =>
      periods.find((p) => p.id === id && p.companyId === companyId) ?? null,
    findOpenPeriodForDate: async (companyId: string, date: string) =>
      periods.find((p) => p.companyId === companyId && p.status === "open" && p.startDate <= date && p.endDate >= date) ?? null,
    findByCompanyId: async (companyId: string) => periods.filter((p) => p.companyId === companyId),
  } as unknown as AccountingPeriodRepository;

  const balanceRepo = {
    applyActivity: async (data: ApplyCall) => {
      applyCalls.push(data);
      const key = `${data.accountId}:${data.periodId}`;
      const current = balances.get(key) ?? { periodDebit: "0", periodCredit: "0" };
      balances.set(key, {
        periodDebit: String(Number(current.periodDebit) + Number(data.debit)),
        periodCredit: String(Number(current.periodCredit) + Number(data.credit)),
      });
      return {};
    },
    findByAccountAndPeriod: async (accountId: string, periodId: string) => {
      const key = `${accountId}:${periodId}`;
      const b = balances.get(key);
      return b
        ? { accountId, periodId, periodDebit: b.periodDebit, periodCredit: b.periodCredit, openingDebit: "0", openingCredit: "0", closingDebit: b.periodDebit, closingCredit: b.periodCredit }
        : null;
    },
    findByCompanyIdAndPeriod: async () => [],
    getTrialBalanceForPeriod: async () => [],
  } as unknown as AccountBalanceRepository;

  const service = new JournalService(journalRepo, accountRepo, periodRepo, balanceRepo);

  return { service, journalRepo, accountRepo, periodRepo, balanceRepo, entries, lines, applyCalls, balances };
}

function validLines(overrides?: Partial<Line>[]) {
  return [
    { accountId: "a1", debit: "100.00", credit: "0", ...(overrides?.[0] ?? {}) },
    { accountId: "a2", debit: "0", credit: "100.00", ...(overrides?.[1] ?? {}) },
  ];
}

describe("JournalService", () => {
  test("create rejects an entry referencing another company's account", async () => {
    const { service } = makeFakes();
    await expect(
      service.create({
        companyId: COMPANY,
        userId: USER,
        date: "2026-03-01",
        type: "general",
        lines: [{ accountId: "a3", debit: "50", credit: "0" }, { accountId: "a2", debit: "0", credit: "50" }],
      }),
    ).rejects.toBeInstanceOf(BadRequestError);
  });

  test("create rejects an unbalanced entry", async () => {
    const { service } = makeFakes();
    await expect(
      service.create({
        companyId: COMPANY,
        userId: USER,
        date: "2026-03-01",
        type: "general",
        lines: [{ accountId: "a1", debit: "100", credit: "0" }, { accountId: "a2", debit: "0", credit: "99" }],
      }),
    ).rejects.toBeInstanceOf(BadRequestError);
  });

  test("create assigns the open period for the entry date", async () => {
    const { service, entries } = makeFakes();
    const created = await service.create({
      companyId: COMPANY,
      userId: USER,
      date: "2026-03-01",
      type: "general",
      lines: validLines(),
    });
    expect(created.periodId).toBe("p1");
    expect(created.status).toBe("draft");
    expect(entries.length).toBe(1);
  });

  test("post rejects an entry with no accounting period", async () => {
    const { service } = makeFakes();
    const created = await service.create({
      companyId: COMPANY,
      userId: USER,
      date: "2027-06-01",
      type: "general",
      lines: validLines(),
    });
    expect(created.periodId).toBeNull();
    await expect(service.post(created.id, COMPANY)).rejects.toBeInstanceOf(BadRequestError);
  });

  test("post rejects an entry in a closed period", async () => {
    const { service, journalRepo } = makeFakes();
    const created = await service.create({
      companyId: COMPANY,
      userId: USER,
      date: "2026-03-01",
      type: "general",
      lines: validLines(),
    });
    await journalRepo.update(created.id, { periodId: "p2" });
    await expect(service.post(created.id, COMPANY)).rejects.toThrow("closed period");
  });

  test("post rejects an entry with an inactive account", async () => {
    const { service } = makeFakes();
    const created = await service.create({
      companyId: COMPANY,
      userId: USER,
      date: "2026-03-01",
      type: "general",
      lines: [{ accountId: "a1", debit: "100", credit: "0" }, { accountId: "a4", debit: "0", credit: "100" }],
    });
    await expect(service.post(created.id, COMPANY)).rejects.toThrow("inactive");
  });

  test("post applies balance activity with correct normal balance sign and claims the entry", async () => {
    const { service, applyCalls, entries } = makeFakes();
    const created = await service.create({
      companyId: COMPANY,
      userId: USER,
      date: "2026-03-01",
      type: "general",
      lines: validLines(),
    });
    const posted = await service.post(created.id, COMPANY);
    expect(posted.status).toBe("posted");
    expect(entries[0].status).toBe("posted");
    expect(applyCalls).toEqual([
      { companyId: COMPANY, accountId: "a1", periodId: "p1", debit: "100.00", credit: "0", isDebitNormal: true },
      { companyId: COMPANY, accountId: "a2", periodId: "p1", debit: "0", credit: "100.00", isDebitNormal: false },
    ]);
  });

  test("post cannot double-apply a concurrent request", async () => {
    const { service } = makeFakes();
    const created = await service.create({
      companyId: COMPANY,
      userId: USER,
      date: "2026-03-01",
      type: "general",
      lines: validLines(),
    });
    await service.post(created.id, COMPANY);
    await expect(service.post(created.id, COMPANY)).rejects.toBeInstanceOf(BadRequestError);
  });

  test("void rejects a draft entry", async () => {
    const { service } = makeFakes();
    const created = await service.create({
      companyId: COMPANY,
      userId: USER,
      date: "2026-03-01",
      type: "general",
      lines: validLines(),
    });
    await expect(service.void(created.id, COMPANY, USER, "mistake")).rejects.toBeInstanceOf(BadRequestError);
  });

  test("void reverses the posted balance activity", async () => {
    const { service, applyCalls, entries } = makeFakes();
    const created = await service.create({
      companyId: COMPANY,
      userId: USER,
      date: "2026-03-01",
      type: "general",
      lines: validLines(),
    });
    await service.post(created.id, COMPANY);
    const voided = await service.void(created.id, COMPANY, USER, "recorded in error");
    expect(voided.status).toBe("voided");
    expect(voided.voidReason).toBe("recorded in error");
    expect(entries[0].status).toBe("voided");
    const reversal = applyCalls.slice(2);
    expect(reversal).toEqual([
      { companyId: COMPANY, accountId: "a1", periodId: "p1", debit: "-100.0000", credit: "0.0000", isDebitNormal: true },
      { companyId: COMPANY, accountId: "a2", periodId: "p1", debit: "0.0000", credit: "-100.0000", isDebitNormal: false },
    ]);
  });

  test("void rejects an entry in a closed period", async () => {
    const { service, journalRepo, entries } = makeFakes();
    const created = await service.create({
      companyId: COMPANY,
      userId: USER,
      date: "2026-03-01",
      type: "general",
      lines: validLines(),
    });
    await service.post(created.id, COMPANY);
    await journalRepo.update(created.id, { periodId: "p2" });
    await expect(service.void(created.id, COMPANY, USER, "too late")).rejects.toThrow("closed period");
    expect(entries[0].status).toBe("posted");
  });

  test("getById hides entries of another company", async () => {
    const { service } = makeFakes();
    const created = await service.create({
      companyId: COMPANY,
      userId: USER,
      date: "2026-03-01",
      type: "general",
      lines: validLines(),
    });
    await expect(service.getById(created.id, OTHER_COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("posting engine createAndPost creates and posts in one call", async () => {
    const { service, applyCalls } = makeFakes();
    const engine = new PostingEngineService(service);
    const result = await engine.createAndPost({
      companyId: COMPANY,
      userId: USER,
      date: "2026-03-01",
      type: "general",
      lines: validLines(),
    });
    expect(result.status).toBe("posted");
    expect(applyCalls.length).toBe(2);
  });
});

describe("JournalService line validation precision", () => {
  test("balanced decimal lines at 4-decimal precision are accepted without float drift", async () => {
    const { service } = makeFakes();
    const created = await service.create({
      companyId: COMPANY,
      userId: USER,
      date: "2026-03-01",
      type: "general",
      lines: [
        { accountId: "a1", debit: "0.1001", credit: "0" },
        { accountId: "a2", debit: "0.2002", credit: "0" },
        { accountId: "a2", debit: "0", credit: "0.3003" },
      ],
    });
    expect(created.lines.length).toBe(3);
  });

  test("off-by-one-cent unbalanced lines are rejected", async () => {
    const { service } = makeFakes();
    await expect(
      service.create({
        companyId: COMPANY,
        userId: USER,
        date: "2026-03-01",
        type: "general",
        lines: [{ accountId: "a1", debit: "100.0001", credit: "0" }, { accountId: "a2", debit: "0", credit: "100.0002" }],
      }),
    ).rejects.toBeInstanceOf(BadRequestError);
  });
});
