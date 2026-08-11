import { db, cashbookEntries } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class CashbookRepository {
  async findById(id: string) {
    const [row] = await db.select().from(cashbookEntries).where(eq(cashbookEntries.id, id)).limit(1);
    return row ?? null;
  }

  async findByCompanyId(companyId: string) {
    return db.select().from(cashbookEntries).where(eq(cashbookEntries.companyId, companyId)).orderBy(desc(cashbookEntries.date));
  }

  async create(data: typeof cashbookEntries.$inferInsert) {
    const [row] = await db.insert(cashbookEntries).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof cashbookEntries.$inferInsert>) {
    const [row] = await db.update(cashbookEntries).set(data).where(eq(cashbookEntries.id, id)).returning();
    return row ?? null;
  }

  async delete(id: string) {
    const [row] = await db.delete(cashbookEntries).where(eq(cashbookEntries.id, id)).returning();
    return row ?? null;
  }
}
