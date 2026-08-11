import { db, emails } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class EmailRepository {
  async findById(id: string) {
    const [row] = await db.select().from(emails).where(eq(emails.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(emails).where(eq(emails.companyId, companyId)).orderBy(desc(emails.createdAt));
  }
  async create(data: typeof emails.$inferInsert) {
    const [row] = await db.insert(emails).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof emails.$inferInsert>) {
    const [row] = await db.update(emails).set(data).where(eq(emails.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(emails).where(eq(emails.id, id)).returning();
    return row ?? null;
  }
}
