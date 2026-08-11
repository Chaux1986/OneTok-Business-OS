import { db, projectTimesheets } from "@onetok/db";
import { eq, desc, and } from "drizzle-orm";

export class TimesheetRepository {
  async findById(id: string) {
    const [row] = await db.select().from(projectTimesheets).where(eq(projectTimesheets.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(projectTimesheets).where(eq(projectTimesheets.companyId, companyId)).orderBy(desc(projectTimesheets.createdAt));
  }
  async findByProjectId(projectId: string) {
    return db.select().from(projectTimesheets).where(eq(projectTimesheets.projectId, projectId)).orderBy(desc(projectTimesheets.createdAt));
  }
  async create(data: typeof projectTimesheets.$inferInsert) {
    const [row] = await db.insert(projectTimesheets).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof projectTimesheets.$inferInsert>) {
    const [row] = await db.update(projectTimesheets).set(data).where(eq(projectTimesheets.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(projectTimesheets).where(eq(projectTimesheets.id, id)).returning();
    return row ?? null;
  }
}
