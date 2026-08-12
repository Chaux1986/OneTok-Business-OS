import { db, bankTransactions } from "@onetok/db";
import { eq, and, isNull, desc, sql } from "drizzle-orm";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export class BankTransactionRepository {
  async withTransaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return db.transaction(fn);
  }
  async findById(id: string, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.select().from(bankTransactions).where(eq(bankTransactions.id, id)).limit(1);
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
  async markVoided(id: string, data: { voidedBy: string; voidReason: string | null }, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(bankTransactions)
      .set({
        voidedAt: new Date(),
        voidedBy: data.voidedBy,
        voidReason: data.voidReason,
      })
      .where(and(eq(bankTransactions.id, id), isNull(bankTransactions.voidedAt)))
      .returning();
    return row ?? null;
  }
  async getNextNumber(companyId: string) {
    const result = await db.select({ maxNum: sql<string>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${bankTransactions.number}, '^BTX-', '', 'g'), '')::int), 0)` }).from(bankTransactions).where(eq(bankTransactions.companyId, companyId));
    const nextNum = (Number(result[0]?.maxNum ?? 0) + 1).toString().padStart(6, "0");
    return `BTX-${nextNum}`;
  }
}
