import { db, apiKeys } from "@onetok/db";
import { eq, and } from "drizzle-orm";

export class ApiKeyRepository {
  async findById(id: string) {
    const [key] = await db.select().from(apiKeys).where(eq(apiKeys.id, id)).limit(1);
    return key ?? null;
  }

  async findByKeyHash(keyHash: string) {
    const [key] = await db.select().from(apiKeys).where(eq(apiKeys.keyHash, keyHash)).limit(1);
    return key ?? null;
  }

  async findByCompanyId(companyId: string) {
    return db.select().from(apiKeys).where(eq(apiKeys.companyId, companyId));
  }

  async create(data: typeof apiKeys.$inferInsert) {
    const [key] = await db.insert(apiKeys).values(data).returning();
    return key;
  }

  async update(id: string, data: Partial<typeof apiKeys.$inferInsert>) {
    const [key] = await db.update(apiKeys).set(data).where(eq(apiKeys.id, id)).returning();
    return key ?? null;
  }

  async delete(id: string) {
    await db.delete(apiKeys).where(eq(apiKeys.id, id));
  }
}
