import { db, webhookEndpoints } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class WebhookEndpointRepository {
  async findById(id: string) {
    const [row] = await db.select().from(webhookEndpoints).where(eq(webhookEndpoints.id, id)).limit(1);
    return row ?? null;
  }
  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(webhookEndpoints).where(and(eq(webhookEndpoints.id, id), eq(webhookEndpoints.companyId, companyId))).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(webhookEndpoints).where(eq(webhookEndpoints.companyId, companyId)).orderBy(desc(webhookEndpoints.createdAt));
  }
  async create(data: typeof webhookEndpoints.$inferInsert) {
    const [row] = await db.insert(webhookEndpoints).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof webhookEndpoints.$inferInsert>) {
    const [row] = await db.update(webhookEndpoints).set(data).where(eq(webhookEndpoints.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(webhookEndpoints).where(eq(webhookEndpoints.id, id)).returning();
    return row ?? null;
  }
}
