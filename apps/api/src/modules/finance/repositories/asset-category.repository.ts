import { db, assetCategories } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class AssetCategoryRepository {
  async findById(id: string) {
    const [row] = await db.select().from(assetCategories).where(eq(assetCategories.id, id)).limit(1);
    return row ?? null;
  }
  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(assetCategories).where(and(eq(assetCategories.id, id), eq(assetCategories.companyId, companyId))).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(assetCategories).where(eq(assetCategories.companyId, companyId)).orderBy(desc(assetCategories.createdAt));
  }
  async create(data: typeof assetCategories.$inferInsert) {
    const [row] = await db.insert(assetCategories).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof assetCategories.$inferInsert>) {
    const [row] = await db.update(assetCategories).set(data).where(eq(assetCategories.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(assetCategories).where(eq(assetCategories.id, id)).returning();
    return row ?? null;
  }
}
