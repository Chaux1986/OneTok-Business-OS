import { db, segments } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class SegmentRepository {
  async findById(id: string) {
    const [row] = await db.select().from(segments).where(eq(segments.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(segments).where(eq(segments.companyId, companyId)).orderBy(desc(segments.createdAt));
  }
  async create(data: typeof segments.$inferInsert) {
    const [row] = await db.insert(segments).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof segments.$inferInsert>) {
    const [row] = await db.update(segments).set(data).where(eq(segments.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(segments).where(eq(segments.id, id)).returning();
    return row ?? null;
  }
}
