import { db, depreciationSchedules } from "@onetok/db";
import { eq, asc } from "drizzle-orm";

export class DepreciationScheduleRepository {
  async findByAssetId(assetId: string) {
    return db.select().from(depreciationSchedules)
      .where(eq(depreciationSchedules.assetId, assetId))
      .orderBy(asc(depreciationSchedules.periodDate));
  }

  async findLastForAsset(assetId: string) {
    const rows = await db.select().from(depreciationSchedules)
      .where(eq(depreciationSchedules.assetId, assetId))
      .orderBy(asc(depreciationSchedules.periodDate))
      .limit(1);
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
