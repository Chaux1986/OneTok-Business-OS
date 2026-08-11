import { db, securityEvents } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class SecurityEventRepository {
  async findById(id: string) {
    const [row] = await db.select().from(securityEvents).where(eq(securityEvents.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(securityEvents).where(eq(securityEvents.companyId, companyId)).orderBy(desc(securityEvents.createdAt));
  }
  async create(data: typeof securityEvents.$inferInsert) {
    const [row] = await db.insert(securityEvents).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof securityEvents.$inferInsert>) {
    const [row] = await db.update(securityEvents).set(data).where(eq(securityEvents.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(securityEvents).where(eq(securityEvents.id, id)).returning();
    return row ?? null;
  }
}
