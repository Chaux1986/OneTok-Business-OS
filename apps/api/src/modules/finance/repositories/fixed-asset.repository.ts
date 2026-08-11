import { db, fixedAssets } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class FixedAssetRepository {
  async findById(id: string) {
    const [row] = await db.select().from(fixedAssets).where(eq(fixedAssets.id, id)).limit(1);
    return row ?? null;
  }
  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(fixedAssets)
      .where(and(eq(fixedAssets.id, id), eq(fixedAssets.companyId, companyId))).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(fixedAssets).where(eq(fixedAssets.companyId, companyId)).orderBy(desc(fixedAssets.createdAt));
  }
  async create(data: typeof fixedAssets.$inferInsert) {
    const [row] = await db.insert(fixedAssets).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof fixedAssets.$inferInsert>) {
    const [row] = await db.update(fixedAssets).set(data).where(eq(fixedAssets.id, id)).returning();
    return row ?? null;
  }
}
