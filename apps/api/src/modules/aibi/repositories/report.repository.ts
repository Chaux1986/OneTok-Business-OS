import { db, reports } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class ReportRepository {
  async findById(id: string) {
    const [row] = await db.select().from(reports).where(eq(reports.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(reports).where(eq(reports.companyId, companyId)).orderBy(desc(reports.createdAt));
  }
  async create(data: typeof reports.$inferInsert) {
    const [row] = await db.insert(reports).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof reports.$inferInsert>) {
    const [row] = await db.update(reports).set(data).where(eq(reports.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(reports).where(eq(reports.id, id)).returning();
    return row ?? null;
  }
}
