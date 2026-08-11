import { db, chatMessages } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class ChatMessageRepository {
  async findById(id: string) {
    const [row] = await db.select().from(chatMessages).where(eq(chatMessages.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(chatMessages).where(eq(chatMessages.companyId, companyId)).orderBy(desc(chatMessages.createdAt));
  }
  async create(data: typeof chatMessages.$inferInsert) {
    const [row] = await db.insert(chatMessages).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof chatMessages.$inferInsert>) {
    const [row] = await db.update(chatMessages).set(data).where(eq(chatMessages.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(chatMessages).where(eq(chatMessages.id, id)).returning();
    return row ?? null;
  }
}
