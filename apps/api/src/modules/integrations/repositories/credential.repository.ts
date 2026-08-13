import { db, integrationCredentials } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class IntegrationCredentialRepository {
  async findById(id: string) {
    const [row] = await db.select().from(integrationCredentials).where(eq(integrationCredentials.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(integrationCredentials).where(eq(integrationCredentials.companyId, companyId)).orderBy(desc(integrationCredentials.createdAt));
  }
  async findByIntegrationIdInCompany(integrationId: string, companyId: string) {
    return db.select().from(integrationCredentials).where(and(eq(integrationCredentials.integrationId, integrationId), eq(integrationCredentials.companyId, companyId))).orderBy(desc(integrationCredentials.createdAt));
  }
  async create(data: typeof integrationCredentials.$inferInsert) {
    const [row] = await db.insert(integrationCredentials).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof integrationCredentials.$inferInsert>) {
    const [row] = await db.update(integrationCredentials).set(data).where(eq(integrationCredentials.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(integrationCredentials).where(eq(integrationCredentials.id, id)).returning();
    return row ?? null;
  }
}
