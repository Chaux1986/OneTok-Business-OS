import { describe, expect, test } from "bun:test";

import { BadRequestError, ConflictError } from "@onetok/shared";

import { PeriodService } from "../modules/accounting/services/period.service.js";
import type { AccountingPeriodRepository } from "../modules/accounting/repositories/accounting-period.repository.js";
import type { AccountRepository } from "../modules/accounting/repositories/account.repository.js";
import type { AccountBalanceRepository } from "../modules/accounting/repositories/account-balance.repository.js";
import type { JournalEntryRepository } from "../modules/accounting/repositories/journal-entry.repository.js";
import type { PostingEngineService } from "../modules/accounting/services/posting-engine.service.js";

const COMPANY = "c1";
const USER = "u1";

function makeFakes() {
  const period = {
    id: "p1", companyId: COMPANY, status: "open",
    startDate: "2026-01-01", endDate: "2026-12-31",
    name: "2026", isFiscalYear: true, closedAt: null, closedBy: null,
  };

  const periodRepo = {
    findByIdInCompany: async () => period,
    findByIdInCompanyForUpdate: async () => period,
    withTransaction: async (fn: (tx: unknown) => Promise<unknown>) => fn("tx"),
    closeIfOpen: async (_id: string, _companyId: string, closedAt: Date, closedBy: string) => ({
      ...period, status: "closed", closedAt, closedBy,
    }),
  } as unknown as AccountingPeriodRepository;

  const accounts = [
    { id: "inc1", companyId: COMPANY, code: "4000", type: "income", isActive: true, name: "Revenue" },
    { id: "exp1", companyId: COMPANY, code: "6000", type: "expense", isActive: true, name: "Salaries" },
    { id: "re1", companyId: COMPANY, code: "300", type: "equity", isActive: true, name: "Retained Earnings" },
  ];

  const accountRepo = {
    findByCompanyId: async () => accounts,
  } as unknown as AccountRepository;

  const balances = [
    { id: "b1", companyId: COMPANY, periodId: "p1", accountId: "inc1", openingDebit: "0", openingCredit: "0", closingDebit: "0", closingCredit: "10000.00" },
    { id: "b2", companyId: COMPANY, periodId: "p1", accountId: "exp1", openingDebit: "0", openingCredit: "0", closingDebit: "3000.00", closingCredit: "0" },
  ];

  const balanceRepo = {
    findByCompanyIdAndPeriod: async () => balances,
  } as unknown as AccountBalanceRepository;

  const closingLines: { accountId: string; debit: string; credit: string }[] = [];

  const journalRepo = {
    findByCompanyId: async () => [],
  } as unknown as JournalEntryRepository;

  const postingEngine = {
    createAndPost: async (data: { lines: { accountId: string; debit: string; credit: string }[] }) => {
      closingLines.push(...data.lines);
      return { id: "je-closing" };
    },
  } as unknown as PostingEngineService;

  return { periodRepo, accountRepo, balanceRepo, journalRepo, postingEngine, closingLines };
}

describe("PeriodService.close", () => {
  test("closes an open period and folds net income to retained earnings", async () => {
    const fakes = makeFakes();
    const svc = new PeriodService(fakes.periodRepo, fakes.accountRepo, fakes.balanceRepo, fakes.journalRepo, fakes.postingEngine);

    const closed = await svc.close("p1", COMPANY, USER);
    expect(closed.status).toBe("closed");

    const incomeLine = fakes.closingLines.find((l) => l.accountId === "inc1");
    const expenseLine = fakes.closingLines.find((l) => l.accountId === "exp1");
    const reLine = fakes.closingLines.find((l) => l.accountId === "re1");

    expect(Number(incomeLine?.debit)).toBe(10000);
    expect(Number(expenseLine?.credit)).toBe(3000);
    expect(Number(reLine?.credit)).toBe(7000);

    const debits = fakes.closingLines.reduce((s, l) => s + Number(l.debit), 0);
    const credits = fakes.closingLines.reduce((s, l) => s + Number(l.credit), 0);
    expect(debits).toBe(credits);
  });

  test("rejects an already-closed period with ConflictError even when the repo row flips underneath", async () => {
    const fakes = makeFakes();
    (fakes.periodRepo as unknown as { findByIdInCompanyForUpdate: () => Promise<{ status: string }> }).findByIdInCompanyForUpdate = async () => ({ status: "closed" });

    const svc = new PeriodService(fakes.periodRepo, fakes.accountRepo, fakes.balanceRepo, fakes.journalRepo, fakes.postingEngine);
    await expect(svc.close("p1", COMPANY, USER)).rejects.toBeInstanceOf(ConflictError);
  });

  test("rejects closing while unposted draft entries remain in the period", async () => {
    const fakes = makeFakes();
    (fakes.journalRepo as unknown as { findByCompanyId: () => Promise<unknown[]> }).findByCompanyId = async () => [{ id: "je-draft" }];

    const svc = new PeriodService(fakes.periodRepo, fakes.accountRepo, fakes.balanceRepo, fakes.journalRepo, fakes.postingEngine);
    await expect(svc.close("p1", COMPANY, USER)).rejects.toBeInstanceOf(BadRequestError);
  });

  test("rejects closing when no retained earnings account exists", async () => {
    const fakes = makeFakes();
    (fakes.accountRepo as unknown as { findByCompanyId: () => Promise<unknown[]> }).findByCompanyId = async () => [
      { id: "inc1", companyId: COMPANY, code: "4000", type: "income", isActive: true, name: "Revenue" },
    ];

    const svc = new PeriodService(fakes.periodRepo, fakes.accountRepo, fakes.balanceRepo, fakes.journalRepo, fakes.postingEngine);
    await expect(svc.close("p1", COMPANY, USER)).rejects.toBeInstanceOf(BadRequestError);
  });

  test("debited retained earnings when the period has a net loss", async () => {
    const fakes = makeFakes();
    (fakes.balanceRepo as unknown as { findByCompanyIdAndPeriod: () => Promise<unknown[]> }).findByCompanyIdAndPeriod = async () => [
      { id: "b1", companyId: COMPANY, periodId: "p1", accountId: "inc1", openingDebit: "0", openingCredit: "0", closingDebit: "0", closingCredit: "2000.00" },
      { id: "b2", companyId: COMPANY, periodId: "p1", accountId: "exp1", openingDebit: "0", openingCredit: "0", closingDebit: "5000.00", closingCredit: "0" },
    ];

    const svc = new PeriodService(fakes.periodRepo, fakes.accountRepo, fakes.balanceRepo, fakes.journalRepo, fakes.postingEngine);
    await svc.close("p1", COMPANY, USER);

    const reLine = fakes.closingLines.find((l) => l.accountId === "re1");
    expect(Number(reLine?.debit)).toBe(3000);
  });
});
