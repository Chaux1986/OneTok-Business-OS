import { db, assetDisposals } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class AssetDisposalRepository {
  async findById(id: string) {
    const [row] = await db.select().from(assetDisposals).where(eq(assetDisposals.id, id)).limit(1);
    return row ?? null;
  }
  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(assetDisposals).where(and(eq(assetDisposals.id, id), eq(assetDisposals.companyId, companyId))).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(assetDisposals).where(eq(assetDisposals.companyId, companyId)).orderBy(desc(assetDisposals.createdAt));
  }
  async findByAssetIdInCompany(assetId: string, companyId: string) {
    return db.select().from(assetDisposals).where(and(eq(assetDisposals.assetId, assetId), eq(assetDisposals.companyId, companyId))).orderBy(desc(assetDisposals.createdAt));
  }
  async create(data: typeof assetDisposals.$inferInsert) {
    const [row] = await db.insert(assetDisposals).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof assetDisposals.$inferInsert>) {
    const [row] = await db.update(assetDisposals).set(data).where(eq(assetDisposals.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(assetDisposals).where(eq(assetDisposals.id, id)).returning();
    return row ?? null;
  }
}
