import { db, pettyCashFunds, pettyCashTransactions } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class PettyCashRepository {
  async findFundById(id: string) {
    const [row] = await db.select().from(pettyCashFunds).where(eq(pettyCashFunds.id, id)).limit(1);
    return row ?? null;
  }

  async findFundsByCompanyId(companyId: string) {
    return db.select().from(pettyCashFunds).where(eq(pettyCashFunds.companyId, companyId)).orderBy(desc(pettyCashFunds.createdAt));
  }

  async createFund(data: typeof pettyCashFunds.$inferInsert) {
    const [row] = await db.insert(pettyCashFunds).values(data).returning();
    return row;
  }

  async updateFund(id: string, data: Partial<typeof pettyCashFunds.$inferInsert>) {
    const [row] = await db.update(pettyCashFunds).set(data).where(eq(pettyCashFunds.id, id)).returning();
    return row ?? null;
  }

  async createTransactionAndUpdateBalance(
    fundId: string,
    companyId: string,
    txData: typeof pettyCashTransactions.$inferInsert,
    newBalance: string,
  ) {
    return db.transaction(async (tx) => {
      const [fund] = await tx.select().from(pettyCashFunds)
        .where(and(eq(pettyCashFunds.id, fundId), eq(pettyCashFunds.companyId, companyId)))
        .limit(1);
      if (!fund) return null;
      const [txRow] = await tx.insert(pettyCashTransactions).values(txData).returning();
      await tx.update(pettyCashFunds).set({ currentBalance: newBalance }).where(eq(pettyCashFunds.id, fundId));
      return txRow;
    });
  }

  async deleteFund(id: string) {
    await db.delete(pettyCashFunds).where(eq(pettyCashFunds.id, id));
  }

  async findTransactionsByFundId(fundId: string) {
    return db.select().from(pettyCashTransactions).where(eq(pettyCashTransactions.fundId, fundId)).orderBy(desc(pettyCashTransactions.date));
  }

  async createTransaction(data: typeof pettyCashTransactions.$inferInsert) {
    const [row] = await db.insert(pettyCashTransactions).values(data).returning();
    return row;
  }

  async findTransactionById(id: string) {
    const [row] = await db.select().from(pettyCashTransactions).where(eq(pettyCashTransactions.id, id)).limit(1);
    return row ?? null;
  }
}
