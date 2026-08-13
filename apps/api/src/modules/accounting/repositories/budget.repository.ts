import {
  db,
  budgets,
  budgetLines,
} from "@onetok/db";

import {
  eq,
  and,
  asc,
} from "drizzle-orm";

export class BudgetRepository {
  async findById(id: string) {
    const [row] = await db.select().from(budgets).where(eq(budgets.id, id)).limit(1);
    return row ?? null;
  }

  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(budgets).where(and(eq(budgets.id, id), eq(budgets.companyId, companyId))).limit(1);
    return row ?? null;
  }

  async findByCompanyId(companyId: string) {
    return db.select().from(budgets).where(eq(budgets.companyId, companyId)).orderBy(asc(budgets.fiscalYear));
  }

  async create(data: typeof budgets.$inferInsert) {
    const [row] = await db.insert(budgets).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof budgets.$inferInsert>) {
    const [row] = await db.update(budgets).set(data).where(eq(budgets.id, id)).returning();
    return row ?? null;
  }

  async delete(id: string) {
    await db.delete(budgets).where(eq(budgets.id, id));
  }
}

export class BudgetLineRepository {
  async findByBudgetId(budgetId: string) {
    return db.select().from(budgetLines).where(eq(budgetLines.budgetId, budgetId)).orderBy(asc(budgetLines.month));
  }

  async findByBudgetIdAndAccount(budgetId: string, accountId: string) {
    return db.select().from(budgetLines).where(
      and(eq(budgetLines.budgetId, budgetId), eq(budgetLines.accountId, accountId)),
    ).orderBy(asc(budgetLines.month));
  }

  async createLines(lines: typeof budgetLines.$inferInsert[]) {
    return db.insert(budgetLines).values(lines).returning();
  }

  async deleteByBudgetId(budgetId: string) {
    await db.delete(budgetLines).where(eq(budgetLines.budgetId, budgetId));
  }
}
