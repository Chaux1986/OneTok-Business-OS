import { db, bankTransfers } from "@onetok/db";
import { eq, desc, sql, or } from "drizzle-orm";

export class BankTransferRepository {
  async findById(id: string) {
    const [row] = await db.select().from(bankTransfers).where(eq(bankTransfers.id, id)).limit(1);
    return row ?? null;
  }

  async findByCompanyId(companyId: string) {
    return db.select().from(bankTransfers).where(eq(bankTransfers.companyId, companyId)).orderBy(desc(bankTransfers.date));
  }

  async create(data: typeof bankTransfers.$inferInsert) {
    const [row] = await db.insert(bankTransfers).values(data).returning();
    return row;
  }

  async getNextNumber(companyId: string) {
    const result = await db.select({ maxNum: sql<string>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${bankTransfers.number}, '^BTR-', '', 'g'), '')::int), 0)` }).from(bankTransfers).where(eq(bankTransfers.companyId, companyId));
    const nextNum = (Number(result[0]?.maxNum ?? 0) + 1).toString().padStart(6, "0");
    return `BTR-${nextNum}`;
  }

  async deleteByBankAccountId(bankAccountId: string) {
    await db.delete(bankTransfers)
      .where(or(eq(bankTransfers.fromBankAccountId, bankAccountId), eq(bankTransfers.toBankAccountId, bankAccountId)));
  }

  async delete(id: string) {
    await db.delete(bankTransfers).where(eq(bankTransfers.id, id));
  }
}
