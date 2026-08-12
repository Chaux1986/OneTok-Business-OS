import {
  db,
  creditNotes,
  creditNoteLines,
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


export class CreditNoteRepository {

  async withTransaction<T>(
    fn: (tx: Tx) => Promise<T>,
  ): Promise<T> {
    return db.transaction(fn);
  }

  async findById(id: string, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.select().from(creditNotes).where(eq(creditNotes.id, id)).limit(1);
    return row ?? null;
  }

  async findByCompanyId(companyId: string) {
    return db.select().from(creditNotes).where(eq(creditNotes.companyId, companyId)).orderBy(desc(creditNotes.date));
  }

  async findByCustomerId(customerId: string, companyId: string) {
    return db.select().from(creditNotes).where(
      and(eq(creditNotes.customerId, customerId), eq(creditNotes.companyId, companyId)),
    ).orderBy(desc(creditNotes.date));
  }

  async create(data: typeof creditNotes.$inferInsert, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.insert(creditNotes).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof creditNotes.$inferInsert>, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(creditNotes).set(data).where(eq(creditNotes.id, id)).returning();
    return row ?? null;
  }

  async updateStatusIf(id: string, fromStatus: string, toStatus: string, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(creditNotes)
      .set({ status: toStatus })
      .where(and(eq(creditNotes.id, id), eq(creditNotes.status, fromStatus)))
      .returning();
    return row ?? null;
  }

  async markVoided(id: string, data: { voidedBy: string; voidReason: string | null }, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(creditNotes)
      .set({
        status: "voided",
        voidedAt: new Date(),
        voidedBy: data.voidedBy,
        voidReason: data.voidReason,
      })
      .where(and(eq(creditNotes.id, id), ne(creditNotes.status, "voided")))
      .returning();
    return row ?? null;
  }

  async delete(id: string) {
    await db.delete(creditNotes).where(eq(creditNotes.id, id));
  }

  async findLinesByCreditNoteId(creditNoteId: string, tx?: Tx) {
    const client = tx ?? db;
    return client.select().from(creditNoteLines).where(eq(creditNoteLines.creditNoteId, creditNoteId));
  }

  async createLine(data: typeof creditNoteLines.$inferInsert, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.insert(creditNoteLines).values(data).returning();
    return row;
  }

  async deleteLinesByCreditNoteId(creditNoteId: string) {
    await db.delete(creditNoteLines).where(eq(creditNoteLines.creditNoteId, creditNoteId));
  }

  async getNextNumber(companyId: string) {
    const result = await db.select({ maxNum: sql<string>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${creditNotes.number}, '^CN-', '', 'g'), '')::int), 0)` }).from(creditNotes).where(eq(creditNotes.companyId, companyId));
    const nextNum = (Number(result[0]?.maxNum ?? 0) + 1).toString().padStart(6, "0");
    return `CN-${nextNum}`;
  }
}
