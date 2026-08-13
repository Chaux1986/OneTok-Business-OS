import { describe, expect, test } from "bun:test";
import { GeneralLedgerService } from "../modules/accounting/services/general-ledger.service.js";
import type { JournalEntryRepository } from "../modules/accounting/repositories/journal-entry.repository.js";
import type { AccountRepository } from "../modules/accounting/repositories/account.repository.js";
import type { AccountBalanceRepository } from "../modules/accounting/repositories/account-balance.repository.js";

const COMPANY = "c1";
const OTHER_COMPANY = "c2";
const ACCOUNT = "11111111-1111-4111-8111-111111111111";
const ENTRY_1 = "22222222-2222-4222-8222-222222222222";
const ENTRY_2 = "33333333-3333-4333-8333-333333333333";

const accountRow = (companyId: string) => ({
  id: ACCOUNT,
  companyId,
  code: "1100",
  name: "Cash",
  type: "asset",
  parentId: null,
  description: null,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
});

const entryRow = (id: string) => ({
  id,
  companyId: COMPANY,
  periodId: null,
  type: "journal",
  number: "JR-000001",
  date: "2025-01-01",
  description: "Opening",
  status: "posted" as const,
  totalDebit: "100.00",
  totalCredit: "100.00",
  postedAt: new Date(),
  postedBy: "u1",
  voidedAt: null,
  voidedBy: null,
  voidReason: null,
  createdAt: new Date(),
  updatedAt: new Date(),
});

function build(
  overrides: {
    findLinesByEntryId?: (entryId: string) => unknown[];
    findLinesByEntryIds?: (entryIds: string[]) => unknown[];
  } = {},
) {
  const calls: { findLinesByEntryId: number; findLinesByEntryIds: string[] | null } = {
    findLinesByEntryId: 0,
    findLinesByEntryIds: null,
  };
  const journalRepo = {
    findByCompanyId: async () => [entryRow(ENTRY_1), entryRow(ENTRY_2)],
    findLinesByEntryId: async (entryId: string) => {
      calls.findLinesByEntryId += 1;
      return overrides.findLinesByEntryId?.(entryId) ?? [];
    },
    findLinesByEntryIds: async (entryIds: string[]) => {
      calls.findLinesByEntryIds = entryIds;
      return overrides.findLinesByEntryIds?.(entryIds) ?? [];
    },
  } as unknown as JournalEntryRepository;
  const accountRepo = {
    findById: async (id: string) => (id === ACCOUNT ? accountRow(COMPANY) : null),
    findByIdsInCompany: async (ids: string[], companyId: string) =>
      companyId === COMPANY ? ids.map((id) => (id === ACCOUNT ? accountRow(COMPANY) : null)).filter(Boolean) : [],
    findByCompanyId: async (companyId: string) => (companyId === COMPANY ? [accountRow(COMPANY)] : []),
  } as unknown as AccountRepository;
  const balanceRepo = {} as unknown as AccountBalanceRepository;
  return { calls, journalRepo, accountRepo, balanceRepo };
}

describe("GeneralLedgerService.getLedger", () => {
  test("batches journal line lookups instead of querying per entry", async () => {
    const { calls, journalRepo, accountRepo, balanceRepo } = build();
    const svc = new GeneralLedgerService(journalRepo, accountRepo, balanceRepo);

    await svc.getLedger(COMPANY);
    expect(calls.findLinesByEntryId).toBe(0);
    expect(calls.findLinesByEntryIds).toEqual([ENTRY_1, ENTRY_2]);
  });

  test("scopes a single-account lookup to the caller company", async () => {
    const { journalRepo, accountRepo, balanceRepo } = build();
    const svc = new GeneralLedgerService(journalRepo, accountRepo, balanceRepo);

    const otherTenant = await svc.getLedger(COMPANY, ACCOUNT);
    expect(otherTenant).toHaveLength(1);

    const otherCompany = await svc.getLedger(OTHER_COMPANY, ACCOUNT);
    expect(otherCompany).toHaveLength(0);
  });

  test("computes running balance using the account normal side", async () => {
    const { journalRepo, accountRepo, balanceRepo } = build({
      findLinesByEntryIds: () => [
        { id: "l1", journalEntryId: ENTRY_1, accountId: ACCOUNT, debit: "0.00", credit: "100.00", description: null, createdAt: new Date() },
        { id: "l2", journalEntryId: ENTRY_2, accountId: ACCOUNT, debit: "0.00", credit: "50.00", description: null, createdAt: new Date() },
      ],
    });
    const svc = new GeneralLedgerService(journalRepo, accountRepo, balanceRepo);

    const [ledger] = await svc.getLedger(COMPANY);
    expect(ledger.transactions.map((t) => t.balance)).toEqual([-100, -150]);
    expect(ledger.closingBalance).toBe(-150);
  });

  test("only counts posted entries", async () => {
    const { journalRepo, accountRepo, balanceRepo } = build();
    (journalRepo as unknown as { findByCompanyId: () => Promise<unknown[]> }).findByCompanyId = async () => [
      { ...entryRow(ENTRY_1), status: "draft" },
    ];
    const svc = new GeneralLedgerService(journalRepo, accountRepo, balanceRepo);

    const [ledger] = await svc.getLedger(COMPANY);
    expect(ledger.transactions).toHaveLength(0);
    expect(ledger.closingBalance).toBe(0);
  });
});
