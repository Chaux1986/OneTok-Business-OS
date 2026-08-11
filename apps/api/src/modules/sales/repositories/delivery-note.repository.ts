import {
  db,
  deliveryNotes,
  deliveryNoteLines,
} from "@onetok/db";

import {
  eq,
  and,
  desc,
  sql,
} from "drizzle-orm";

export class DeliveryNoteRepository {

  async findById(id: string) {
    const [row] = await db.select().from(deliveryNotes).where(eq(deliveryNotes.id, id)).limit(1);
    return row ?? null;
  }

  async findByCompanyId(companyId: string) {
    return db.select().from(deliveryNotes).where(eq(deliveryNotes.companyId, companyId)).orderBy(desc(deliveryNotes.date));
  }

  async findByCustomerId(customerId: string, companyId: string) {
    return db.select().from(deliveryNotes).where(
      and(eq(deliveryNotes.customerId, customerId), eq(deliveryNotes.companyId, companyId)),
    ).orderBy(desc(deliveryNotes.date));
  }

  async create(data: typeof deliveryNotes.$inferInsert) {
    const [row] = await db.insert(deliveryNotes).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof deliveryNotes.$inferInsert>) {
    const [row] = await db.update(deliveryNotes).set(data).where(eq(deliveryNotes.id, id)).returning();
    return row ?? null;
  }

  async delete(id: string) {
    await db.delete(deliveryNotes).where(eq(deliveryNotes.id, id));
  }

  async findLinesByDeliveryNoteId(deliveryNoteId: string) {
    return db.select().from(deliveryNoteLines).where(eq(deliveryNoteLines.deliveryNoteId, deliveryNoteId));
  }

  async createLine(data: typeof deliveryNoteLines.$inferInsert) {
    const [row] = await db.insert(deliveryNoteLines).values(data).returning();
    return row;
  }

  async deleteLinesByDeliveryNoteId(deliveryNoteId: string) {
    await db.delete(deliveryNoteLines).where(eq(deliveryNoteLines.deliveryNoteId, deliveryNoteId));
  }

  async getNextNumber(companyId: string) {
    const result = await db.select({ maxNum: sql<string>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${deliveryNotes.number}, '^DN-', '', 'g'), '')::int), 0)` }).from(deliveryNotes).where(eq(deliveryNotes.companyId, companyId));
    const nextNum = (Number(result[0]?.maxNum ?? 0) + 1).toString().padStart(6, "0");
    return `DN-${nextNum}`;
  }
}
