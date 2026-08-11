import { db, assetValuations } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class AssetValuationRepository {
  async findById(id: string) {
    const [row] = await db.select().from(assetValuations).where(eq(assetValuations.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(assetValuations).where(eq(assetValuations.companyId, companyId)).orderBy(desc(assetValuations.createdAt));
  }
  async findByAssetId(assetId: string) {
    return db.select().from(assetValuations).where(eq(assetValuations.assetId, assetId)).orderBy(desc(assetValuations.createdAt));
  }
  async create(data: typeof assetValuations.$inferInsert) {
    const [row] = await db.insert(assetValuations).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof assetValuations.$inferInsert>) {
    const [row] = await db.update(assetValuations).set(data).where(eq(assetValuations.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(assetValuations).where(eq(assetValuations.id, id)).returning();
    return row ?? null;
  }
}
