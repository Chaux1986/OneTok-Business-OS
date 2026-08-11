import { db, bankTransactions } from "@onetok/db";
import { eq, desc, sql } from "drizzle-orm";

export class BankTransactionRepository {
  async findById(id: string) {
    const [row] = await db.select().from(bankTransactions).where(eq(bankTransactions.id, id)).limit(1);
    return row ?? null;
  }
  async findByBankAccountId(bankAccountId: string) {
    return db.select().from(bankTransactions).where(eq(bankTransactions.bankAccountId, bankAccountId)).orderBy(desc(bankTransactions.date));
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(bankTransactions).where(eq(bankTransactions.companyId, companyId)).orderBy(desc(bankTransactions.date));
  }
  async create(data: typeof bankTransactions.$inferInsert) {
    const [row] = await db.insert(bankTransactions).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof bankTransactions.$inferInsert>) {
    const [row] = await db.update(bankTransactions).set(data).where(eq(bankTransactions.id, id)).returning();
    return row ?? null;
  }
  async getNextNumber(companyId: string) {
    const result = await db.select({ maxNum: sql<string>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${bankTransactions.number}, '^BTX-', '', 'g'), '')::int), 0)` }).from(bankTransactions).where(eq(bankTransactions.companyId, companyId));
    const nextNum = (Number(result[0]?.maxNum ?? 0) + 1).toString().padStart(6, "0");
    return `BTX-${nextNum}`;
  }
}
