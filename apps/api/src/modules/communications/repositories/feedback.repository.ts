import { db, feedback } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class FeedbackRepository {
  async findById(id: string) {
    const [row] = await db.select().from(feedback).where(eq(feedback.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(feedback).where(eq(feedback.companyId, companyId)).orderBy(desc(feedback.createdAt));
  }
  async create(data: typeof feedback.$inferInsert) {
    const [row] = await db.insert(feedback).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof feedback.$inferInsert>) {
    const [row] = await db.update(feedback).set(data).where(eq(feedback.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(feedback).where(eq(feedback.id, id)).returning();
    return row ?? null;
  }
}
