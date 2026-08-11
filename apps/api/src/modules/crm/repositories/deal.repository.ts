import { db, deals } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class DealRepository {
  async findById(id: string) {
    const [row] = await db.select().from(deals).where(eq(deals.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(deals).where(eq(deals.companyId, companyId)).orderBy(desc(deals.createdAt));
  }
  async create(data: typeof deals.$inferInsert) {
    const [row] = await db.insert(deals).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof deals.$inferInsert>) {
    const [row] = await db.update(deals).set(data).where(eq(deals.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(deals).where(eq(deals.id, id)).returning();
    return row ?? null;
  }
}
