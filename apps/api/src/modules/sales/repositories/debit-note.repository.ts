import {
  db,
  debitNotes,
  debitNoteLines,
} from "@onetok/db";

import {
  eq,
  and,
  ne,
  desc,
  sql,
} from "drizzle-orm";


type Tx =
  Parameters<
    Parameters<typeof db.transaction>[0]
  >[0];


export class DebitNoteRepository {

  async withTransaction<T>(
    fn: (tx: Tx) => Promise<T>,
  ): Promise<T> {
    return db.transaction(fn);
  }

  async findById(id: string, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.select().from(debitNotes).where(eq(debitNotes.id, id)).limit(1);
    return row ?? null;
  }

  async findByCompanyId(companyId: string) {
    return db.select().from(debitNotes).where(eq(debitNotes.companyId, companyId)).orderBy(desc(debitNotes.date));
  }

  async findByCustomerId(customerId: string, companyId: string) {
    return db.select().from(debitNotes).where(
      and(eq(debitNotes.customerId, customerId), eq(debitNotes.companyId, companyId)),
    ).orderBy(desc(debitNotes.date));
  }

  async create(data: typeof debitNotes.$inferInsert, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.insert(debitNotes).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof debitNotes.$inferInsert>, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(debitNotes).set(data).where(eq(debitNotes.id, id)).returning();
    return row ?? null;
  }

  async updateStatusIf(id: string, fromStatus: string, toStatus: string, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(debitNotes)
      .set({ status: toStatus })
      .where(and(eq(debitNotes.id, id), eq(debitNotes.status, fromStatus)))
      .returning();
    return row ?? null;
  }

  async markVoided(id: string, data: { voidedBy: string; voidReason: string | null }, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(debitNotes)
      .set({
        status: "voided",
        voidedAt: new Date(),
        voidedBy: data.voidedBy,
        voidReason: data.voidReason,
      })
      .where(and(eq(debitNotes.id, id), ne(debitNotes.status, "voided")))
      .returning();
    return row ?? null;
  }

  async delete(id: string) {
    await db.delete(debitNotes).where(eq(debitNotes.id, id));
  }

  async findLinesByDebitNoteId(debitNoteId: string, tx?: Tx) {
    const client = tx ?? db;
    return client.select().from(debitNoteLines).where(eq(debitNoteLines.debitNoteId, debitNoteId));
  }

  async createLine(data: typeof debitNoteLines.$inferInsert, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.insert(debitNoteLines).values(data).returning();
    return row;
  }

  async deleteLinesByDebitNoteId(debitNoteId: string) {
    await db.delete(debitNoteLines).where(eq(debitNoteLines.debitNoteId, debitNoteId));
  }

  async getNextNumber(companyId: string) {
    const result = await db.select({ maxNum: sql<string>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${debitNotes.number}, '^DRN-', '', 'g'), '')::int), 0)` }).from(debitNotes).where(eq(debitNotes.companyId, companyId));
    const nextNum = (Number(result[0]?.maxNum ?? 0) + 1).toString().padStart(6, "0");
    return `DRN-${nextNum}`;
  }
}
