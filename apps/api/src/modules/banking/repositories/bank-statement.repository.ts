import { db, bankStatements, bankStatementLines, bankAccounts } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class BankStatementRepository {
  async findById(id: string) {
    const [row] = await db.select().from(bankStatements).where(eq(bankStatements.id, id)).limit(1);
    return row ?? null;
  }

  async findByCompanyId(companyId: string) {
    return db
      .select({
        id: bankStatements.id,
        companyId: bankStatements.companyId,
        bankAccountId: bankStatements.bankAccountId,
        statementDate: bankStatements.statementDate,
        endingBalance: bankStatements.endingBalance,
        totalDeposits: bankStatements.totalDeposits,
        totalWithdrawals: bankStatements.totalWithdrawals,
        fileName: bankStatements.fileName,
        status: bankStatements.status,
        uploadedBy: bankStatements.uploadedBy,
        createdAt: bankStatements.createdAt,
        updatedAt: bankStatements.updatedAt,
        accountName: bankAccounts.name,
        accountNumber: bankAccounts.accountNumber,
      })
      .from(bankStatements)
      .innerJoin(bankAccounts, eq(bankStatements.bankAccountId, bankAccounts.id))
      .where(eq(bankStatements.companyId, companyId))
      .orderBy(desc(bankStatements.createdAt));
  }

  async findLinesByStatementId(statementId: string) {
    return db
      .select()
      .from(bankStatementLines)
      .where(eq(bankStatementLines.statementId, statementId))
      .orderBy(bankStatementLines.date);
  }

  async create(data: typeof bankStatements.$inferInsert) {
    const [row] = await db.insert(bankStatements).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof bankStatements.$inferInsert>) {
    const [row] = await db.update(bankStatements).set(data).where(eq(bankStatements.id, id)).returning();
    return row ?? null;
  }

  async delete(id: string) {
    await db.delete(bankStatements).where(eq(bankStatements.id, id));
  }

  async createLine(data: typeof bankStatementLines.$inferInsert) {
    const [row] = await db.insert(bankStatementLines).values(data).returning();
    return row;
  }

  async findLineById(id: string) {
    const [row] = await db.select().from(bankStatementLines).where(eq(bankStatementLines.id, id)).limit(1);
    return row ?? null;
  }

  async updateLine(id: string, data: Partial<typeof bankStatementLines.$inferInsert>) {
    const [row] = await db.update(bankStatementLines).set(data).where(eq(bankStatementLines.id, id)).returning();
    return row ?? null;
  }

  async findLinesByCompanyId(companyId: string) {
    return db
      .select({
        id: bankStatementLines.id,
        statementId: bankStatementLines.statementId,
        date: bankStatementLines.date,
        description: bankStatementLines.description,
        reference: bankStatementLines.reference,
        debitAmount: bankStatementLines.debitAmount,
        creditAmount: bankStatementLines.creditAmount,
        isMatched: bankStatementLines.isMatched,
        matchedTransactionId: bankStatementLines.matchedTransactionId,
        createdAt: bankStatementLines.createdAt,
      })
      .from(bankStatementLines)
      .innerJoin(bankStatements, eq(bankStatementLines.statementId, bankStatements.id))
      .where(eq(bankStatements.companyId, companyId));
  }
}
