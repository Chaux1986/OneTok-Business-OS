import type {
  BudgetRepository,
  BudgetLineRepository,
} from "../repositories/budget.repository.js";

import type {
  AccountRepository,
} from "../repositories/account.repository.js";

import { ConflictError } from "@onetok/shared";
import { addDecimal } from "../money.js";

export class BudgetService {
  constructor(
    private readonly budgetRepo: BudgetRepository,
    private readonly budgetLineRepo: BudgetLineRepository,
    private readonly accountRepo: AccountRepository,
  ) {}

  async list(companyId: string) {
    const items = await this.budgetRepo.findByCompanyId(companyId);
    const result = [];
    for (const b of items) {
      const lines = await this.budgetLineRepo.findByBudgetId(b.id);
      const total = lines.reduce((sum, l) => addDecimal(sum, String(l.amount)), "0");
      result.push({ ...b, totalLines: Number(total), lineCount: lines.length });
    }
    return result;
  }

  async getById(id: string, companyId: string) {
    const budget = await this.budgetRepo.findByIdInCompany(id, companyId);
    if (!budget) return null;
    const lines = await this.budgetLineRepo.findByBudgetId(id);
    const accounts = await this.accountRepo.findByCompanyId(companyId);
    const accountMap = new Map(accounts.map(a => [a.id, a]));
    const linesWithAccount = lines.map(l => ({
      ...l,
      accountCode: accountMap.get(l.accountId)?.code || "",
      accountName: accountMap.get(l.accountId)?.name || "",
    }));
    return { ...budget, lines: linesWithAccount };
  }

  async create(data: {
    name: string;
    fiscalYear: string;
    description?: string;
    companyId: string;
    lines?: { accountId: string; month: string; amount: string }[];
  }) {
    const budget = await this.budgetRepo.create({
      name: data.name,
      fiscalYear: data.fiscalYear,
      description: data.description,
      companyId: data.companyId,
    });

    if (data.lines && data.lines.length > 0) {
      await this.budgetLineRepo.createLines(
        data.lines.map(l => ({ ...l, budgetId: budget.id })),
      );
    }

    return this.getById(budget.id, data.companyId);
  }

  async update(id: string, data: {
    name?: string;
    description?: string;
    status?: "draft" | "active" | "closed";
    lines?: { accountId: string; month: string; amount: string }[];
    companyId: string;
  }) {
    const budget = await this.budgetRepo.findByIdInCompany(id, data.companyId);
    if (!budget) return null;

    await this.budgetRepo.update(id, {
      name: data.name,
      description: data.description,
      status: data.status,
    });

    if (data.lines) {
      await this.budgetLineRepo.deleteByBudgetId(id);
      if (data.lines.length > 0) {
        await this.budgetLineRepo.createLines(
          data.lines.map(l => ({ ...l, budgetId: id })),
        );
      }
    }

    return this.getById(id, data.companyId);
  }

  async delete(id: string, companyId: string) {
    const budget = await this.budgetRepo.findByIdInCompany(id, companyId);
    if (!budget) return false;
    await this.budgetRepo.delete(id);
    return true;
  }
}
