import { db, systemSettings } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class SystemSettingRepository {
  async findById(id: string) {
    const [row] = await db.select().from(systemSettings).where(eq(systemSettings.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(systemSettings).where(eq(systemSettings.companyId, companyId)).orderBy(desc(systemSettings.createdAt));
  }
  async create(data: typeof systemSettings.$inferInsert) {
    const [row] = await db.insert(systemSettings).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof systemSettings.$inferInsert>) {
    const [row] = await db.update(systemSettings).set(data).where(eq(systemSettings.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(systemSettings).where(eq(systemSettings.id, id)).returning();
    return row ?? null;
  }
}
