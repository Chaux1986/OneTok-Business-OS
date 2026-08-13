import { db, integrationLogs } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class IntegrationLogRepository {
  async findById(id: string) {
    const [row] = await db.select().from(integrationLogs).where(eq(integrationLogs.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(integrationLogs).where(eq(integrationLogs.companyId, companyId)).orderBy(desc(integrationLogs.createdAt));
  }
  async findByIntegrationIdInCompany(integrationId: string, companyId: string) {
    return db.select().from(integrationLogs).where(and(eq(integrationLogs.integrationId, integrationId), eq(integrationLogs.companyId, companyId))).orderBy(desc(integrationLogs.createdAt));
  }
  async create(data: typeof integrationLogs.$inferInsert) {
    const [row] = await db.insert(integrationLogs).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof integrationLogs.$inferInsert>) {
    const [row] = await db.update(integrationLogs).set(data).where(eq(integrationLogs.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(integrationLogs).where(eq(integrationLogs.id, id)).returning();
    return row ?? null;
  }
}
