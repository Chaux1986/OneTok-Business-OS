import { db, campaigns } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class CampaignRepository {
  async findById(id: string) {
    const [row] = await db.select().from(campaigns).where(eq(campaigns.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(campaigns).where(eq(campaigns.companyId, companyId)).orderBy(desc(campaigns.createdAt));
  }
  async create(data: typeof campaigns.$inferInsert) {
    const [row] = await db.insert(campaigns).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof campaigns.$inferInsert>) {
    const [row] = await db.update(campaigns).set(data).where(eq(campaigns.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(campaigns).where(eq(campaigns.id, id)).returning();
    return row ?? null;
  }
}
