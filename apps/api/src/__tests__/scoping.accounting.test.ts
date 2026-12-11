import { describe, expect, test } from "bun:test";
import { NotFoundError } from "@onetok/shared";
import { AccountService } from "../modules/accounting/services/account.service.js";
import { BudgetService } from "../modules/accounting/services/budget.service.js";
import { RecurringTemplateService } from "../modules/accounting/services/recurring-template.service.js";
import { JournalService } from "../modules/accounting/services/journal.service.js";
import { PeriodService } from "../modules/accounting/services/period.service.js";
import { ReportingService } from "../modules/accounting/services/reporting.service.js";
import type { AccountRepository } from "../modules/accounting/repositories/account.repository.js";
import type { BudgetRepository, BudgetLineRepository } from "../modules/accounting/repositories/budget.repository.js";
import type { RecurringTemplateRepository } from "../modules/accounting/repositories/recurring-template.repository.js";
import type { JournalEntryRepository } from "../modules/accounting/repositories/journal-entry.repository.js";
import type { AccountingPeriodRepository } from "../modules/accounting/repositories/accounting-period.repository.js";
import type { AccountBalanceRepository } from "../modules/accounting/repositories/account-balance.repository.js";
import type { CustomerRepository } from "../modules/sales/repositories/customer.repository.js";
import type { SupplierRepository } from "../modules/purchasing/repositories/supplier.repository.js";

const COMPANY = "c1";
const OTHER_COMPANY = "c2";

const accountRow = (companyId: string) => ({
  id: "acct-1",
  companyId,
  code: "1000",
  name: "Cash",
  type: "asset",
  subType: null,
  parentId: null,
  description: null,
  currency: "PGK",
  isActive: true,
  isSystem: false,
  createdAt: new Date(),
  updatedAt: new Date(),
});

const budgetRow = (companyId: string) => ({
  id: "budget-1",
  companyId,
  name: "FY2025",
  fiscalYear: "2025",
  description: null,
  status: "draft",
  createdAt: new Date(),
  updatedAt: new Date(),
});

const templateRow = (companyId: string) => ({
  id: "tmpl-1",
  companyId,
  name: "Rent",
  description: null,
  type: "general",
  frequency: "monthly",
  interval: 1,
  dayOfMonth: null,
  dayOfWeek: null,
  month: null,
  startDate: "2025-01-01",
  endDate: null,
  nextDate: "2025-01-01",
  lastDate: null,
  status: "active",
  reference: null,
  lines: null,
  createdAt: new Date(),
  updatedAt: new Date(),
});

const journalRow = (companyId: string) => ({
  id: "je-1",
  companyId,
  periodId: "period-1",
  number: "JE-0001",
  date: "2025-01-01",
  type: "general",
  status: "draft",
  description: null,
  reference: null,
  createdBy: "user-1",
  postedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
});

const periodRow = (companyId: string) => ({
  id: "period-1",
  companyId,
  name: "Jan 2025",
  startDate: "2025-01-01",
  endDate: "2025-01-31",
  isFiscalYear: false,
  status: "open",
  closedAt: null,
  closedBy: null,
  createdAt: new Date(),
  updatedAt: new Date(),
});

describe("AccountService (cross-tenant)", () => {
  test("getById rejects an account owned by another company", async () => {
    const repo = {
      findByIdInCompany: async (_id: string, companyId: string) => (companyId === OTHER_COMPANY ? accountRow(OTHER_COMPANY) : null),
    } as unknown as AccountRepository;
    const svc = new AccountService(repo);

    await expect(svc.getById("acct-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
    const own = await svc.getById("acct-1", OTHER_COMPANY);
    expect(own.code).toBe("1000");
  });

  test("create rejects a parent account owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
      findByCodeAndCompany: async () => null,
    } as unknown as AccountRepository;
    const svc = new AccountService(repo);

    await expect(svc.create({ code: "1001", name: "Cash 2", type: "asset", currency: "PGK", parentId: "acct-1", companyId: COMPANY }))
      .rejects.toBeInstanceOf(NotFoundError);
  });

  test("update rejects an account owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as AccountRepository;
    const svc = new AccountService(repo);

    await expect(svc.update("acct-1", { name: "renamed" }, COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("delete rejects an account owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as AccountRepository;
    const svc = new AccountService(repo);

    await expect(svc.delete("acct-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("BudgetService (cross-tenant)", () => {
  test("getById returns null for a budget owned by another company", async () => {
    const budgetRepo = {
      findByIdInCompany: async (_id: string, companyId: string) => (companyId === OTHER_COMPANY ? budgetRow(OTHER_COMPANY) : null),
    } as unknown as BudgetRepository;
    const lineRepo = {
      findByBudgetId: async () => [],
    } as unknown as BudgetLineRepository;
    const accountRepo = {
      findByCompanyId: async () => [],
    } as unknown as AccountRepository;
    const svc = new BudgetService(budgetRepo, lineRepo, accountRepo);

    expect(await svc.getById("budget-1", COMPANY)).toBeNull();
    const own = await svc.getById("budget-1", OTHER_COMPANY);
    expect(own?.fiscalYear).toBe("2025");
  });

  test("update returns null for a budget owned by another company", async () => {
    const budgetRepo = {
      findByIdInCompany: async () => null,
    } as unknown as BudgetRepository;
    const svc = new BudgetService(budgetRepo, {} as BudgetLineRepository, {} as AccountRepository);

    expect(await svc.update("budget-1", { name: "renamed", companyId: COMPANY })).toBeNull();
  });

  test("delete returns false for a budget owned by another company", async () => {
    const budgetRepo = {
      findByIdInCompany: async () => null,
    } as unknown as BudgetRepository;
    const svc = new BudgetService(budgetRepo, {} as BudgetLineRepository, {} as AccountRepository);

    expect(await svc.delete("budget-1", COMPANY)).toBeFalse();
  });
});

describe("RecurringTemplateService (cross-tenant)", () => {
  test("getById returns null for a template owned by another company", async () => {
    const repo = {
      findByIdInCompany: async (_id: string, companyId: string) => (companyId === OTHER_COMPANY ? templateRow(OTHER_COMPANY) : null),
    } as unknown as RecurringTemplateRepository;
    const svc = new RecurringTemplateService(repo, {} as JournalEntryRepository);

    expect(await svc.getById("tmpl-1", COMPANY)).toBeNull();
    const own = await svc.getById("tmpl-1", OTHER_COMPANY);
    expect(own?.frequency).toBe("monthly");
  });

  test("update returns null for a template owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as RecurringTemplateRepository;
    const svc = new RecurringTemplateService(repo, {} as JournalEntryRepository);

    expect(await svc.update("tmpl-1", { name: "renamed", companyId: COMPANY })).toBeNull();
  });

  test("delete returns false for a template owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as RecurringTemplateRepository;
    const svc = new RecurringTemplateService(repo, {} as JournalEntryRepository);

    expect(await svc.delete("tmpl-1", COMPANY)).toBeFalse();
  });
});

describe("JournalService (cross-tenant)", () => {
  test("getById rejects a journal entry owned by another company", async () => {
    const journalRepo = {
      findByIdInCompany: async (_id: string, companyId: string) => (companyId === OTHER_COMPANY ? journalRow(OTHER_COMPANY) : null),
      findLinesByEntryId: async () => [],
    } as unknown as JournalEntryRepository;
    const svc = new JournalService(journalRepo, {} as AccountRepository, {} as AccountingPeriodRepository, {} as AccountBalanceRepository);

    await expect(svc.getById("je-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
    const own = await svc.getById("je-1", OTHER_COMPANY);
    expect(own.number).toBe("JE-0001");
  });

  test("post rejects a journal entry owned by another company", async () => {
    const journalRepo = {
      findByIdInCompany: async () => null,
    } as unknown as JournalEntryRepository;
    const svc = new JournalService(journalRepo, {} as AccountRepository, {} as AccountingPeriodRepository, {} as AccountBalanceRepository);

    await expect(svc.post("je-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("void rejects a journal entry owned by another company", async () => {
    const journalRepo = {
      findByIdInCompany: async () => null,
    } as unknown as JournalEntryRepository;
    const svc = new JournalService(journalRepo, {} as AccountRepository, {} as AccountingPeriodRepository, {} as AccountBalanceRepository);

    await expect(svc.void("je-1", COMPANY, "user-1", "test")).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("PeriodService (cross-tenant)", () => {
  test("getById rejects a period owned by another company", async () => {
    const periodRepo = {
      findByIdInCompany: async (_id: string, companyId: string) => (companyId === OTHER_COMPANY ? periodRow(OTHER_COMPANY) : null),
    } as unknown as AccountingPeriodRepository;
    const svc = new PeriodService(periodRepo);

    await expect(svc.getById("period-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
    const own = await svc.getById("period-1", OTHER_COMPANY);
    expect(own.status).toBe("open");
  });

  test("close rejects a period owned by another company", async () => {
    const periodRepo = {
      findByIdInCompany: async () => null,
    } as unknown as AccountingPeriodRepository;
    const svc = new PeriodService(periodRepo);

    await expect(svc.close("period-1", COMPANY, "user-1")).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("ReportingService (cross-tenant)", () => {
  test("customerStatement returns null for a customer owned by another company", async () => {
    const customerRepo = {
      findByIdInCompany: async () => null,
    } as unknown as CustomerRepository;
    const svc = new ReportingService(
      {} as JournalEntryRepository,
      {} as AccountBalanceRepository,
      {} as AccountRepository,
      {} as AccountingPeriodRepository,
      {} as never,
      {} as never,
      {} as never,
      customerRepo,
      {} as SupplierRepository,
      {} as never,
      {} as BudgetRepository,
      {} as BudgetLineRepository,
    );

    expect(await svc.customerStatement("cust-1", COMPANY)).toBeNull();
  });

  test("supplierStatement returns null for a supplier owned by another company", async () => {
    const supplierRepo = {
      findByIdInCompany: async () => null,
    } as unknown as SupplierRepository;
    const svc = new ReportingService(
      {} as JournalEntryRepository,
      {} as AccountBalanceRepository,
      {} as AccountRepository,
      {} as AccountingPeriodRepository,
      {} as never,
      {} as never,
      {} as never,
      {} as CustomerRepository,
      supplierRepo,
      {} as never,
      {} as BudgetRepository,
      {} as BudgetLineRepository,
    );

    expect(await svc.supplierStatement("sup-1", COMPANY)).toBeNull();
  });

  test("budgetVsActual returns null for a budget owned by another company", async () => {
    const budgetRepo = {
      findByIdInCompany: async () => null,
    } as unknown as BudgetRepository;
    const svc = new ReportingService(
      {} as JournalEntryRepository,
      {} as AccountBalanceRepository,
      {} as AccountRepository,
      {} as AccountingPeriodRepository,
      {} as never,
      {} as never,
      {} as never,
      {} as CustomerRepository,
      {} as SupplierRepository,
      {} as never,
      budgetRepo,
      {} as BudgetLineRepository,
    );

    expect(await svc.budgetVsActual(COMPANY, "budget-1", "period-1")).toBeNull();
  });
});

describe("RecurringTemplateService.processDue (period assignment)", () => {
  test("assigns the open period for the entry date instead of null", async () => {
    const created: Array<{ periodId: string | null }> = [];
    const templateRepo = {
      findDueTemplates: async () => [
        {
          id: "tmpl-1", companyId: COMPANY, name: "Rent", type: "expense",
          frequency: "monthly", interval: 1, dayOfMonth: 1,
          status: "active", lines: [
            { accountId: "exp1", debit: "1000.00", credit: "0" },
            { accountId: "bank", debit: "0", credit: "1000.00" },
          ],
        },
      ],
      update: async () => ({}),
    } as unknown as RecurringTemplateRepository;
    const periodRepo = {
      findOpenPeriodForDate: async (_companyId: string, date: string) => ({ id: `p-${date}` }),
    } as unknown as AccountingPeriodRepository;
    const journalRepo = {
      getNextNumber: async () => "RE-0001",
      create: async (data: { periodId: string | null }) => {
        created.push(data);
        return { id: "je-1" };
      },
      createLines: async () => ({}),
    } as unknown as JournalEntryRepository;

    const svc = new RecurringTemplateService(templateRepo, journalRepo, periodRepo);
    await svc.processDue("2026-03-01");

    expect(created).toHaveLength(1);
    expect(created[0].periodId).toBe("p-2026-03-01");
  });

  test("falls back to null periodId when no open period exists or no period repo is wired", async () => {
    const created: Array<{ periodId: string | null }> = [];
    const templateRepo = {
      findDueTemplates: async () => [
        {
          id: "tmpl-1", companyId: COMPANY, name: "Rent", type: "expense",
          frequency: "monthly", interval: 1, dayOfMonth: 1,
          status: "active", lines: [
            { accountId: "exp1", debit: "1000.00", credit: "0" },
            { accountId: "bank", debit: "0", credit: "1000.00" },
          ],
        },
      ],
      update: async () => ({}),
    } as unknown as RecurringTemplateRepository;
    const journalRepo = {
      getNextNumber: async () => "RE-0001",
      create: async (data: { periodId: string | null }) => {
        created.push(data);
        return { id: "je-1" };
      },
      createLines: async () => ({}),
    } as unknown as JournalEntryRepository;

    const svc = new RecurringTemplateService(templateRepo, journalRepo);
    await svc.processDue("2026-03-01");

    expect(created[0].periodId).toBeNull();
  });
});
