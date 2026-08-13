import { db, depreciationSchedules } from "@onetok/db";
import { eq, and, asc, desc } from "drizzle-orm";

export class DepreciationScheduleRepository {
  async findByAssetId(assetId: string) {
    return db.select().from(depreciationSchedules)
      .where(eq(depreciationSchedules.assetId, assetId))
      .orderBy(asc(depreciationSchedules.periodDate));
  }

  async findByAssetIdInCompany(assetId: string, companyId: string) {
    return db.select().from(depreciationSchedules)
      .where(and(eq(depreciationSchedules.assetId, assetId), eq(depreciationSchedules.companyId, companyId)))
      .orderBy(asc(depreciationSchedules.periodDate));
  }

  findLastForAssetQuery(assetId: string) {
    return db.select().from(depreciationSchedules)
      .where(eq(depreciationSchedules.assetId, assetId))
      .orderBy(desc(depreciationSchedules.periodDate))
      .limit(1);
  }

  async findLastForAsset(assetId: string) {
    const rows = await this.findLastForAssetQuery(assetId);
    return rows[0] ?? null;
  }

  async create(data: typeof depreciationSchedules.$inferInsert) {
    const [row] = await db.insert(depreciationSchedules).values(data).returning();
    return row;
  }

  async createMany(data: typeof depreciationSchedules.$inferInsert[]) {
    return db.insert(depreciationSchedules).values(data).returning();
  }
}
