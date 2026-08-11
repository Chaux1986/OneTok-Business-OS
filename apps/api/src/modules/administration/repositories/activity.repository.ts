import { db, userActivityLogs } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class UserActivityLogRepository {
  async findById(id: string) {
    const [row] = await db.select().from(userActivityLogs).where(eq(userActivityLogs.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(userActivityLogs).where(eq(userActivityLogs.companyId, companyId)).orderBy(desc(userActivityLogs.createdAt));
  }
  async create(data: typeof userActivityLogs.$inferInsert) {
    const [row] = await db.insert(userActivityLogs).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof userActivityLogs.$inferInsert>) {
    const [row] = await db.update(userActivityLogs).set(data).where(eq(userActivityLogs.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(userActivityLogs).where(eq(userActivityLogs.id, id)).returning();
    return row ?? null;
  }
}
