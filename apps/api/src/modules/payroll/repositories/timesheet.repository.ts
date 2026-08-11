import { db, timesheets } from "@onetok/db";
import { eq, and, desc, gte, lte } from "drizzle-orm";

export class TimesheetRepository {
  async findById(id: string) {
    const [row] = await db.select().from(timesheets).where(eq(timesheets.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(timesheets).where(eq(timesheets.companyId, companyId)).orderBy(desc(timesheets.date));
  }
  async findByEmployeeId(employeeId: string, companyId: string) {
    return db.select().from(timesheets)
      .where(and(eq(timesheets.employeeId, employeeId), eq(timesheets.companyId, companyId)))
      .orderBy(desc(timesheets.date));
  }
  async findByDateRange(companyId: string, from: string, to: string) {
    return db.select().from(timesheets)
      .where(and(eq(timesheets.companyId, companyId), gte(timesheets.date, from), lte(timesheets.date, to)))
      .orderBy(desc(timesheets.date));
  }
  async create(data: typeof timesheets.$inferInsert) {
    const [row] = await db.insert(timesheets).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof timesheets.$inferInsert>) {
    const [row] = await db.update(timesheets).set(data).where(eq(timesheets.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    await db.delete(timesheets).where(eq(timesheets.id, id));
  }
  async getWeeklySummary(employeeId: string, companyId: string, weekStart: string, weekEnd: string) {
    return db.select().from(timesheets)
      .where(and(eq(timesheets.employeeId, employeeId), eq(timesheets.companyId, companyId), gte(timesheets.date, weekStart), lte(timesheets.date, weekEnd)))
      .orderBy(timesheets.date);
  }
}
