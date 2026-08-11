import { db, attendance } from "@onetok/db";
import { eq, and, desc, sql } from "drizzle-orm";

export class AttendanceRepository {
  async findByCompanyId(companyId: string) {
    return db.select().from(attendance).where(eq(attendance.companyId, companyId)).orderBy(desc(attendance.date)).execute();
  }

  async findById(id: string) {
    const [row] = await db.select().from(attendance).where(eq(attendance.id, id)).execute();
    return row || null;
  }

  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(attendance).where(and(eq(attendance.id, id), eq(attendance.companyId, companyId))).execute();
    return row || null;
  }

  async findByEmployeeId(employeeId: string, companyId: string) {
    return db.select().from(attendance).where(and(eq(attendance.employeeId, employeeId), eq(attendance.companyId, companyId))).orderBy(desc(attendance.date)).execute();
  }

  async findByDate(companyId: string, date: string) {
    return db.select().from(attendance).where(and(eq(attendance.companyId, companyId), eq(attendance.date, date))).execute();
  }

  async create(data: typeof attendance.$inferInsert) {
    const [row] = await db.insert(attendance).values(data).returning().execute();
    return row;
  }

  async update(id: string, data: Partial<typeof attendance.$inferInsert>) {
    const [row] = await db.update(attendance).set(data).where(eq(attendance.id, id)).returning().execute();
    return row;
  }

  async delete(id: string) {
    const [row] = await db.delete(attendance).where(eq(attendance.id, id)).returning().execute();
    return row;
  }
}
