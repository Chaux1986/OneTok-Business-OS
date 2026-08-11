import { db, insights } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class InsightRepository {
  async findById(id: string) {
    const [row] = await db.select().from(insights).where(eq(insights.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(insights).where(eq(insights.companyId, companyId)).orderBy(desc(insights.createdAt));
  }
  async create(data: typeof insights.$inferInsert) {
    const [row] = await db.insert(insights).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof insights.$inferInsert>) {
    const [row] = await db.update(insights).set(data).where(eq(insights.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(insights).where(eq(insights.id, id)).returning();
    return row ?? null;
  }
}
