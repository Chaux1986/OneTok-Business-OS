import { db, announcements } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class AnnouncementRepository {
  async findById(id: string) {
    const [row] = await db.select().from(announcements).where(eq(announcements.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(announcements).where(eq(announcements.companyId, companyId)).orderBy(desc(announcements.createdAt));
  }
  async create(data: typeof announcements.$inferInsert) {
    const [row] = await db.insert(announcements).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof announcements.$inferInsert>) {
    const [row] = await db.update(announcements).set(data).where(eq(announcements.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(announcements).where(eq(announcements.id, id)).returning();
    return row ?? null;
  }
}
