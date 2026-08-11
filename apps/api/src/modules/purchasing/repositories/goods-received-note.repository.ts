import { db, goodsReceivedNotes, goodsReceivedNoteLines } from "@onetok/db";
import { eq, and, desc, sql } from "drizzle-orm";

export class GoodsReceivedNoteRepository {
  async findById(id: string) {
    const [row] = await db.select().from(goodsReceivedNotes).where(eq(goodsReceivedNotes.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(goodsReceivedNotes).where(eq(goodsReceivedNotes.companyId, companyId)).orderBy(desc(goodsReceivedNotes.receivedDate));
  }
  async findByPurchaseOrderId(poId: string, companyId: string) {
    return db.select().from(goodsReceivedNotes).where(and(eq(goodsReceivedNotes.purchaseOrderId, poId), eq(goodsReceivedNotes.companyId, companyId)));
  }
  async create(data: typeof goodsReceivedNotes.$inferInsert) {
    const [row] = await db.insert(goodsReceivedNotes).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof goodsReceivedNotes.$inferInsert>) {
    const [row] = await db.update(goodsReceivedNotes).set(data).where(eq(goodsReceivedNotes.id, id)).returning();
    return row ?? null;
  }

  async updateStatusIf(id: string, fromStatus: string, toStatus: string) {
    const [row] = await db.update(goodsReceivedNotes)
      .set({ status: toStatus })
      .where(and(eq(goodsReceivedNotes.id, id), eq(goodsReceivedNotes.status, fromStatus)))
      .returning();
    return row ?? null;
  }
  async delete(id: string) {
    await db.delete(goodsReceivedNotes).where(eq(goodsReceivedNotes.id, id));
  }
  async createLines(lines: typeof goodsReceivedNoteLines.$inferInsert[]) {
    return db.insert(goodsReceivedNoteLines).values(lines).returning();
  }
  async findLinesByGrnId(grnId: string) {
    return db.select().from(goodsReceivedNoteLines).where(eq(goodsReceivedNoteLines.grnId, grnId));
  }
  async getNextNumber(companyId: string) {
    const result = await db.select({ maxNum: sql<string>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${goodsReceivedNotes.number}, '^GRN-', '', 'g'), '')::int), 0)` }).from(goodsReceivedNotes).where(eq(goodsReceivedNotes.companyId, companyId));
    const nextNum = (Number(result[0]?.maxNum ?? 0) + 1).toString().padStart(6, "0");
    return `GRN-${nextNum}`;
  }
}
