import {
  db,
  creditNotes,
  creditNoteLines,
} from "@onetok/db";

import {
  eq,
  and,
  desc,
  sql,
} from "drizzle-orm";

export class CreditNoteRepository {

  async findById(id: string) {
    const [row] = await db.select().from(creditNotes).where(eq(creditNotes.id, id)).limit(1);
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

  async create(data: typeof creditNotes.$inferInsert) {
    const [row] = await db.insert(creditNotes).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof creditNotes.$inferInsert>) {
    const [row] = await db.update(creditNotes).set(data).where(eq(creditNotes.id, id)).returning();
    return row ?? null;
  }

  async delete(id: string) {
    await db.delete(creditNotes).where(eq(creditNotes.id, id));
  }

  async findLinesByCreditNoteId(creditNoteId: string) {
    return db.select().from(creditNoteLines).where(eq(creditNoteLines.creditNoteId, creditNoteId));
  }

  async createLine(data: typeof creditNoteLines.$inferInsert) {
    const [row] = await db.insert(creditNoteLines).values(data).returning();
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
