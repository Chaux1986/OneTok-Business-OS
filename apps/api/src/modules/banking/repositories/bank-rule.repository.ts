import { db, bankRules } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class BankRuleRepository {
  async findById(id: string) {
    const [row] = await db.select().from(bankRules).where(eq(bankRules.id, id)).limit(1);
    return row ?? null;
  }

  async findByCompanyId(companyId: string) {
    return db
      .select()
      .from(bankRules)
      .where(eq(bankRules.companyId, companyId))
      .orderBy(desc(bankRules.priority));
  }

  async create(data: typeof bankRules.$inferInsert) {
    const [row] = await db.insert(bankRules).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof bankRules.$inferInsert>) {
    const [row] = await db.update(bankRules).set(data).where(eq(bankRules.id, id)).returning();
    return row ?? null;
  }

  async delete(id: string) {
    await db.delete(bankRules).where(eq(bankRules.id, id));
  }
}
