import { db, reconciliations, reconciliationEntries, bankTransactions } from "@onetok/db";
import { eq, and, desc, sql } from "drizzle-orm";

export class ReconciliationRepository {
  async findById(id: string) {
    const [row] = await db.select().from(reconciliations).where(eq(reconciliations.id, id)).limit(1);
    return row ?? null;
  }

  async findByCompanyId(companyId: string) {
    return db.select().from(reconciliations).where(eq(reconciliations.companyId, companyId)).orderBy(desc(reconciliations.createdAt));
  }

  async findByBankAccountId(bankAccountId: string, status?: string) {
    const filters = [eq(reconciliations.bankAccountId, bankAccountId)];
    if (status) filters.push(eq(reconciliations.status, status));
    return db.select().from(reconciliations).where(and(...filters)).orderBy(desc(reconciliations.createdAt));
  }

  async create(data: typeof reconciliations.$inferInsert) {
    const [row] = await db.insert(reconciliations).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof reconciliations.$inferInsert>) {
    const [row] = await db.update(reconciliations).set(data).where(eq(reconciliations.id, id)).returning();
    return row ?? null;
  }

  async delete(id: string) {
    await db.delete(reconciliations).where(eq(reconciliations.id, id));
  }

  async getNextNumber(companyId: string) {
    const result = await db.select({ maxNum: sql<string>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${reconciliations.number}, '^REC-', '', 'g'), '')::int), 0)` }).from(reconciliations).where(eq(reconciliations.companyId, companyId));
    const nextNum = (Number(result[0]?.maxNum ?? 0) + 1).toString().padStart(6, "0");
    return `REC-${nextNum}`;
  }

  async createEntries(entries: typeof reconciliationEntries.$inferInsert[]) {
    if (entries.length === 0) return [];
    return db.insert(reconciliationEntries).values(entries).returning();
  }

  async findEntriesByReconciliationId(reconciliationId: string) {
    return db.select().from(reconciliationEntries).where(eq(reconciliationEntries.reconciliationId, reconciliationId));
  }

  async updateEntry(id: string, data: Partial<typeof reconciliationEntries.$inferInsert>) {
    const [row] = await db.update(reconciliationEntries).set(data).where(eq(reconciliationEntries.id, id)).returning();
    return row ?? null;
  }

  async findUnmatchedByBankAccount(bankAccountId: string) {
    return db.select().from(bankTransactions)
      .where(and(
        eq(bankTransactions.bankAccountId, bankAccountId),
        eq(bankTransactions.reconciled, false),
      ))
      .orderBy(desc(bankTransactions.date));
  }
}
