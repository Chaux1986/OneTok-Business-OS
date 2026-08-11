import { db, projectBudgets } from "@onetok/db";
import { eq, desc, and } from "drizzle-orm";

export class BudgetRepository {
  async findById(id: string) {
    const [row] = await db.select().from(projectBudgets).where(eq(projectBudgets.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(projectBudgets).where(eq(projectBudgets.companyId, companyId)).orderBy(desc(projectBudgets.createdAt));
  }
  async findByProjectId(projectId: string) {
    return db.select().from(projectBudgets).where(eq(projectBudgets.projectId, projectId)).orderBy(desc(projectBudgets.createdAt));
  }
  async create(data: typeof projectBudgets.$inferInsert) {
    const [row] = await db.insert(projectBudgets).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof projectBudgets.$inferInsert>) {
    const [row] = await db.update(projectBudgets).set(data).where(eq(projectBudgets.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(projectBudgets).where(eq(projectBudgets.id, id)).returning();
    return row ?? null;
  }
}
