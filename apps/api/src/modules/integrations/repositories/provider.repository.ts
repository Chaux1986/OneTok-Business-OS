import { db, integrationProviders } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class IntegrationProviderRepository {
  async findById(id: string) {
    const [row] = await db.select().from(integrationProviders).where(eq(integrationProviders.id, id)).limit(1);
    return row ?? null;
  }
  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(integrationProviders).where(and(eq(integrationProviders.id, id), eq(integrationProviders.companyId, companyId))).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(integrationProviders).where(eq(integrationProviders.companyId, companyId)).orderBy(desc(integrationProviders.createdAt));
  }
  async create(data: typeof integrationProviders.$inferInsert) {
    const [row] = await db.insert(integrationProviders).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof integrationProviders.$inferInsert>) {
    const [row] = await db.update(integrationProviders).set(data).where(eq(integrationProviders.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(integrationProviders).where(eq(integrationProviders.id, id)).returning();
    return row ?? null;
  }
}
