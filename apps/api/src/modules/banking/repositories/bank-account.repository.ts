import { db, bankAccounts, bankTransactions } from "@onetok/db";
import { eq, and, asc, sql } from "drizzle-orm";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export class BankAccountRepository {
  async findById(id: string) {
    const [row] = await db.select().from(bankAccounts).where(eq(bankAccounts.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(bankAccounts).where(eq(bankAccounts.companyId, companyId)).orderBy(asc(bankAccounts.code));
  }
  async findByCodeAndCompany(code: string, companyId: string) {
    const [row] = await db.select().from(bankAccounts).where(and(eq(bankAccounts.code, code), eq(bankAccounts.companyId, companyId))).limit(1);
    return row ?? null;
  }
  async create(data: typeof bankAccounts.$inferInsert) {
    const [row] = await db.insert(bankAccounts).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof bankAccounts.$inferInsert>) {
    const [row] = await db.update(bankAccounts).set(data).where(eq(bankAccounts.id, id)).returning();
    return row ?? null;
  }

  async createTransactionAndUpdateBalance(
    companyId: string,
    bankAccountId: string,
    txData: typeof bankTransactions.$inferInsert,
    newBalance: string,
  ) {
    return db.transaction(async (tx) => {
      const [acct] = await tx.select().from(bankAccounts)
        .where(and(eq(bankAccounts.id, bankAccountId), eq(bankAccounts.companyId, companyId)))
        .limit(1);
      if (!acct) return null;
      const [txRow] = await tx.insert(bankTransactions).values(txData).returning();
      await tx.update(bankAccounts).set({ currentBalance: newBalance }).where(eq(bankAccounts.id, bankAccountId));
      return txRow;
    });
  }
  async adjustBalance(bankAccountId: string, companyId: string, delta: string, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(bankAccounts)
      .set({
        currentBalance: sql`GREATEST(${bankAccounts.currentBalance}::numeric + ${delta}::numeric, 0)`,
      })
      .where(and(eq(bankAccounts.id, bankAccountId), eq(bankAccounts.companyId, companyId)))
      .returning();
    return row ?? null;
  }
  async delete(id: string) {
    await db.delete(bankAccounts).where(eq(bankAccounts.id, id));
  }
}
