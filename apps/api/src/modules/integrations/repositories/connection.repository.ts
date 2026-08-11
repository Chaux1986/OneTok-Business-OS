import { db, integrations } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class IntegrationRepository {
  async findById(id: string) {
    const [row] = await db.select().from(integrations).where(eq(integrations.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(integrations).where(eq(integrations.companyId, companyId)).orderBy(desc(integrations.createdAt));
  }
  async findByProviderId(providerId: string) {
    return db.select().from(integrations).where(eq(integrations.providerId, providerId)).orderBy(desc(integrations.createdAt));
  }
  async create(data: typeof integrations.$inferInsert) {
    const [row] = await db.insert(integrations).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof integrations.$inferInsert>) {
    const [row] = await db.update(integrations).set(data).where(eq(integrations.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(integrations).where(eq(integrations.id, id)).returning();
    return row ?? null;
  }
}
