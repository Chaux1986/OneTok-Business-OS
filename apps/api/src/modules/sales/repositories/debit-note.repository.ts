import {
  db,
  debitNotes,
  debitNoteLines,
} from "@onetok/db";

import {
  eq,
  and,
  desc,
  sql,
} from "drizzle-orm";

export class DebitNoteRepository {

  async findById(id: string) {
    const [row] = await db.select().from(debitNotes).where(eq(debitNotes.id, id)).limit(1);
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

  async create(data: typeof debitNotes.$inferInsert) {
    const [row] = await db.insert(debitNotes).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof debitNotes.$inferInsert>) {
    const [row] = await db.update(debitNotes).set(data).where(eq(debitNotes.id, id)).returning();
    return row ?? null;
  }

  async delete(id: string) {
    await db.delete(debitNotes).where(eq(debitNotes.id, id));
  }

  async findLinesByDebitNoteId(debitNoteId: string) {
    return db.select().from(debitNoteLines).where(eq(debitNoteLines.debitNoteId, debitNoteId));
  }

  async createLine(data: typeof debitNoteLines.$inferInsert) {
    const [row] = await db.insert(debitNoteLines).values(data).returning();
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
