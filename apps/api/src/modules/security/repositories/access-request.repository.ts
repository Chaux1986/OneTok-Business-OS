import { db, accessRequests } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class AccessRequestRepository {
  async findById(id: string) {
    const [row] = await db.select().from(accessRequests).where(eq(accessRequests.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(accessRequests).where(eq(accessRequests.companyId, companyId)).orderBy(desc(accessRequests.createdAt));
  }
  async create(data: typeof accessRequests.$inferInsert) {
    const [row] = await db.insert(accessRequests).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof accessRequests.$inferInsert>) {
    const [row] = await db.update(accessRequests).set(data).where(eq(accessRequests.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(accessRequests).where(eq(accessRequests.id, id)).returning();
    return row ?? null;
  }
}
