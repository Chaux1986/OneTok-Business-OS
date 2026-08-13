import { db, assetTransfers } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class AssetTransferRepository {
  async findById(id: string) {
    const [row] = await db.select().from(assetTransfers).where(eq(assetTransfers.id, id)).limit(1);
    return row ?? null;
  }
  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(assetTransfers).where(and(eq(assetTransfers.id, id), eq(assetTransfers.companyId, companyId))).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(assetTransfers).where(eq(assetTransfers.companyId, companyId)).orderBy(desc(assetTransfers.createdAt));
  }
  async findByAssetIdInCompany(assetId: string, companyId: string) {
    return db.select().from(assetTransfers).where(and(eq(assetTransfers.assetId, assetId), eq(assetTransfers.companyId, companyId))).orderBy(desc(assetTransfers.createdAt));
  }
  async create(data: typeof assetTransfers.$inferInsert) {
    const [row] = await db.insert(assetTransfers).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof assetTransfers.$inferInsert>) {
    const [row] = await db.update(assetTransfers).set(data).where(eq(assetTransfers.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(assetTransfers).where(eq(assetTransfers.id, id)).returning();
    return row ?? null;
  }
}
