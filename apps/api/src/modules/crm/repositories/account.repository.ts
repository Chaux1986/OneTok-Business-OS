import { db, crmAccounts } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class CrmAccountRepository {
  async findById(id: string) {
    const [row] = await db.select().from(crmAccounts).where(eq(crmAccounts.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(crmAccounts).where(eq(crmAccounts.companyId, companyId)).orderBy(desc(crmAccounts.createdAt));
  }
  async create(data: typeof crmAccounts.$inferInsert) {
    const [row] = await db.insert(crmAccounts).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof crmAccounts.$inferInsert>) {
    const [row] = await db.update(crmAccounts).set(data).where(eq(crmAccounts.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(crmAccounts).where(eq(crmAccounts.id, id)).returning();
    return row ?? null;
  }
}
