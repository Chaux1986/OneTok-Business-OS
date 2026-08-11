import { db, smsMessages } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class SmsMessageRepository {
  async findById(id: string) {
    const [row] = await db.select().from(smsMessages).where(eq(smsMessages.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(smsMessages).where(eq(smsMessages.companyId, companyId)).orderBy(desc(smsMessages.createdAt));
  }
  async create(data: typeof smsMessages.$inferInsert) {
    const [row] = await db.insert(smsMessages).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof smsMessages.$inferInsert>) {
    const [row] = await db.update(smsMessages).set(data).where(eq(smsMessages.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(smsMessages).where(eq(smsMessages.id, id)).returning();
    return row ?? null;
  }
}
