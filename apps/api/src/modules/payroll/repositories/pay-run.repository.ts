import { db, payRuns, paySlips, paySlipLines } from "@onetok/db";
import { eq, and, desc, sql, isNull } from "drizzle-orm";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export class PayRunRepository {
  async withTransaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return db.transaction(fn);
  }

  async findById(id: string, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.select().from(payRuns).where(eq(payRuns.id, id)).limit(1);
    return row ?? null;
  }
  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(payRuns).where(and(eq(payRuns.id, id), eq(payRuns.companyId, companyId))).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(payRuns).where(eq(payRuns.companyId, companyId)).orderBy(desc(payRuns.payDate));
  }
  async create(data: typeof payRuns.$inferInsert) {
    const [row] = await db.insert(payRuns).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof payRuns.$inferInsert>, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(payRuns).set(data).where(eq(payRuns.id, id)).returning();
    return row ?? null;
  }
  async markVoided(id: string, data: { voidedBy: string; voidReason: string | null }, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(payRuns)
      .set({
        status: "voided",
        voidedAt: new Date(),
        voidedBy: data.voidedBy,
        voidReason: data.voidReason,
      })
      .where(and(eq(payRuns.id, id), isNull(payRuns.voidedAt)))
      .returning();
    return row ?? null;
  }
  async claimJournalEntry(id: string, journalEntryId: string, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(payRuns)
      .set({ journalEntryId })
      .where(and(eq(payRuns.id, id), isNull(payRuns.journalEntryId)))
      .returning();
    return row ?? null;
  }
  async getNextNumber(companyId: string) {
    const result = await db.select({ maxNum: sql<string>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${payRuns.number}, '^PR-', '', 'g'), '')::int), 0)` }).from(payRuns).where(eq(payRuns.companyId, companyId));
    const nextNum = (Number(result[0]?.maxNum ?? 0) + 1).toString().padStart(6, "0");
    return `PR-${nextNum}`;
  }
}

export class PaySlipRepository {
  async findById(id: string, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.select().from(paySlips).where(eq(paySlips.id, id)).limit(1);
    return row ?? null;
  }
  async findByPayRunId(payRunId: string, tx?: Tx) {
    const client = tx ?? db;
    return client.select().from(paySlips).where(eq(paySlips.payRunId, payRunId));
  }
  async create(data: typeof paySlips.$inferInsert, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.insert(paySlips).values(data).returning();
    return row;
  }
  async createLines(lines: typeof paySlipLines.$inferInsert[], tx?: Tx) {
    const client = tx ?? db;
    return client.insert(paySlipLines).values(lines).returning();
  }
  async findLinesByPaySlipId(paySlipId: string) {
    return db.select().from(paySlipLines).where(eq(paySlipLines.paySlipId, paySlipId));
  }
  async markVoidedByPayRun(payRunId: string, data: { voidedBy: string; voidReason: string | null }, tx?: Tx) {
    const client = tx ?? db;
    return client.update(paySlips)
      .set({
        voidedAt: new Date(),
        voidedBy: data.voidedBy,
        voidReason: data.voidReason,
      })
      .where(and(eq(paySlips.payRunId, payRunId), isNull(paySlips.voidedAt)))
      .returning();
  }
  async getNextNumber(companyId: string) {
    const result = await db.select({ maxNum: sql<string>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${paySlips.number}, '^PS-', '', 'g'), '')::int), 0)` }).from(paySlips).where(eq(paySlips.companyId, companyId));
    const nextNum = (Number(result[0]?.maxNum ?? 0) + 1).toString().padStart(6, "0");
    return `PS-${nextNum}`;
  }
}
