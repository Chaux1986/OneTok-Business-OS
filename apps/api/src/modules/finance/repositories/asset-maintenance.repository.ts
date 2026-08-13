import { db, assetMaintenance } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class AssetMaintenanceRepository {
  async findById(id: string) {
    const [row] = await db.select().from(assetMaintenance).where(eq(assetMaintenance.id, id)).limit(1);
    return row ?? null;
  }
  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(assetMaintenance).where(and(eq(assetMaintenance.id, id), eq(assetMaintenance.companyId, companyId))).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(assetMaintenance).where(eq(assetMaintenance.companyId, companyId)).orderBy(desc(assetMaintenance.createdAt));
  }
  async findByAssetIdInCompany(assetId: string, companyId: string) {
    return db.select().from(assetMaintenance).where(and(eq(assetMaintenance.assetId, assetId), eq(assetMaintenance.companyId, companyId))).orderBy(desc(assetMaintenance.createdAt));
  }
  async create(data: typeof assetMaintenance.$inferInsert) {
    const [row] = await db.insert(assetMaintenance).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof assetMaintenance.$inferInsert>) {
    const [row] = await db.update(assetMaintenance).set(data).where(eq(assetMaintenance.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(assetMaintenance).where(eq(assetMaintenance.id, id)).returning();
    return row ?? null;
  }
}
