import { describe, expect, test } from "bun:test";

import { ReportingService } from "../modules/accounting/services/reporting.service.js";
import type { AccountBalanceRepository } from "../modules/accounting/repositories/account-balance.repository.js";
import type { AccountRepository } from "../modules/accounting/repositories/account.repository.js";
import type { AccountingPeriodRepository } from "../modules/accounting/repositories/accounting-period.repository.js";
import type { JournalEntryRepository } from "../modules/accounting/repositories/journal-entry.repository.js";

const COMPANY = "c1";

function makeReportingService(overrides?: { accounts?: unknown[]; balances?: unknown[] }) {
  const accounts = overrides?.accounts ?? [
    { id: "cash", companyId: COMPANY, code: "1000", type: "asset", isActive: true, name: "Cash" },
    { id: "pay", companyId: COMPANY, code: "2000", type: "liability", isActive: true, name: "Payable" },
    { id: "re", companyId: COMPANY, code: "300", type: "equity", isActive: true, name: "Retained Earnings" },
    { id: "inc", companyId: COMPANY, code: "4000", type: "income", isActive: true, name: "Revenue" },
    { id: "exp", companyId: COMPANY, code: "6000", type: "expense", isActive: true, name: "Salaries" },
  ];

  const balances = overrides?.balances ?? [
    { id: "b1", companyId: COMPANY, periodId: "p1", accountId: "cash", openingDebit: "0", openingCredit: "0", closingDebit: "20000.00", closingCredit: "0" },
    { id: "b2", companyId: COMPANY, periodId: "p1", accountId: "pay", openingDebit: "0", openingCredit: "0", closingDebit: "0", closingCredit: "4000.00" },
    { id: "b3", companyId: COMPANY, periodId: "p1", accountId: "re", openingDebit: "0", openingCredit: "0", closingDebit: "0", closingCredit: "9000.00" },
    { id: "b4", companyId: COMPANY, periodId: "p1", accountId: "inc", openingDebit: "0", openingCredit: "0", closingDebit: "0", closingCredit: "10000.00" },
    { id: "b5", companyId: COMPANY, periodId: "p1", accountId: "exp", openingDebit: "0", openingCredit: "0", closingDebit: "3000.00", closingCredit: "0" },
  ];

  const accountRepo = { findByCompanyId: async () => accounts } as unknown as AccountRepository;
  const balanceRepo = { findByCompanyIdAndPeriod: async () => balances } as unknown as AccountBalanceRepository;
  const periodRepo = { findOpenPeriodForDate: async () => ({ id: "p1" }) } as unknown as AccountingPeriodRepository;

  const svc = new ReportingService(
    {} as JournalEntryRepository,
    balanceRepo,
    accountRepo,
    periodRepo,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
  );
  return svc;
}

describe("ReportingService.trialBalance", () => {
  test("sums closing debit/credit with exact decimal math (no float drift)", async () => {
    const svc = makeReportingService({
      accounts: [
        { id: "a1", companyId: COMPANY, code: "1000", type: "asset", isActive: true, name: "Cash" },
        { id: "a2", companyId: COMPANY, code: "2000", type: "asset", isActive: true, name: "Bank" },
        { id: "a3", companyId: COMPANY, code: "3000", type: "liability", isActive: true, name: "Payable" },
      ],
      balances: [
        { id: "b1", companyId: COMPANY, periodId: "p1", accountId: "a1", openingDebit: "0", openingCredit: "0", closingDebit: "0.10", closingCredit: "0" },
        { id: "b2", companyId: COMPANY, periodId: "p1", accountId: "a2", openingDebit: "0", openingCredit: "0", closingDebit: "0.20", closingCredit: "0" },
        { id: "b3", companyId: COMPANY, periodId: "p1", accountId: "a3", openingDebit: "0", openingCredit: "0", closingDebit: "0", closingCredit: "0.30" },
      ],
    });

    const tb = await svc.trialBalance(COMPANY, "p1");
    expect(tb.totalDebit).toBe("0.3000");
    expect(tb.totalCredit).toBe("0.3000");
    expect(tb.isBalanced).toBeTrue();
  });
});

describe("ReportingService.balanceSheet", () => {
  test("folds period income/expense into a Net Income equity line and balances the statement", async () => {
    const svc = makeReportingService();
    const sheet = await svc.balanceSheet(COMPANY, "p1");

    expect(sheet.assets.map((l) => l.code)).toEqual(["1000"]);
    expect(sheet.liabilities.map((l) => l.code)).toEqual(["2000"]);
    expect(sheet.equity.map((l) => l.code)).toEqual(["300", ""]);

    const netIncome = sheet.equity.find((l) => l.name === "Net Income");
    expect(Number(netIncome?.amount)).toBe(7000);

    expect(Number(sheet.totalAssets)).toBe(20000);
    expect(Number(sheet.totalLiabilities)).toBe(4000);
    expect(Number(sheet.totalEquity)).toBe(16000);
    expect(Number(sheet.totalAssets)).toBe(Number(sheet.totalLiabilities) + Number(sheet.totalEquity));
  });
});
