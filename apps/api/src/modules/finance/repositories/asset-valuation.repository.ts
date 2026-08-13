import { db, assetValuations } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class AssetValuationRepository {
  async findById(id: string) {
    const [row] = await db.select().from(assetValuations).where(eq(assetValuations.id, id)).limit(1);
    return row ?? null;
  }
  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(assetValuations).where(and(eq(assetValuations.id, id), eq(assetValuations.companyId, companyId))).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(assetValuations).where(eq(assetValuations.companyId, companyId)).orderBy(desc(assetValuations.createdAt));
  }
  async findByAssetIdInCompany(assetId: string, companyId: string) {
    return db.select().from(assetValuations).where(and(eq(assetValuations.assetId, assetId), eq(assetValuations.companyId, companyId))).orderBy(desc(assetValuations.createdAt));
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
