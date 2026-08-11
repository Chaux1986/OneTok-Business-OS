import { db, projects, projectTasks, projectExpenses } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class ProjectRepository {
  async findById(id: string) {
    const [row] = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(projects).where(eq(projects.companyId, companyId)).orderBy(desc(projects.createdAt));
  }
  async create(data: typeof projects.$inferInsert) {
    const [row] = await db.insert(projects).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof projects.$inferInsert>) {
    const [row] = await db.update(projects).set(data).where(eq(projects.id, id)).returning();
    return row ?? null;
  }
  async findExpensesByProjectId(projectId: string) {
    return db.select().from(projectExpenses).where(eq(projectExpenses.projectId, projectId)).orderBy(desc(projectExpenses.date));
  }
  async createExpense(data: typeof projectExpenses.$inferInsert) {
    const [row] = await db.insert(projectExpenses).values(data).returning();
    return row;
  }
  async delete(id: string) {
    await db.delete(projects).where(eq(projects.id, id));
  }
  async deleteExpense(id: string) {
    await db.delete(projectExpenses).where(eq(projectExpenses.id, id));
  }
}

export class ProjectTaskRepository {
  async findById(id: string) {
    const [row] = await db.select().from(projectTasks).where(eq(projectTasks.id, id)).limit(1);
    return row ?? null;
  }
  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db
      .select()
      .from(projectTasks)
      .innerJoin(projects, eq(projectTasks.projectId, projects.id))
      .where(
        and(eq(projectTasks.id, id), eq(projects.companyId, companyId)),
      )
      .limit(1);
    return row ?? null;
  }
  async findByProjectId(projectId: string) {
    return db.select().from(projectTasks).where(eq(projectTasks.projectId, projectId)).orderBy(desc(projectTasks.createdAt));
  }
  async create(data: typeof projectTasks.$inferInsert) {
    const [row] = await db.insert(projectTasks).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof projectTasks.$inferInsert>) {
    const [row] = await db.update(projectTasks).set(data).where(eq(projectTasks.id, id)).returning();
    return row ?? null;
  }
}
