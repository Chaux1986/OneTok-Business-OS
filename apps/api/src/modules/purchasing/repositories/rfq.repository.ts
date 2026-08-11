import { db, rfqs, rfqLines, rfqResponses } from "@onetok/db";
import { eq, and, desc, sql } from "drizzle-orm";

export class RfqRepository {
  async findById(id: string) {
    const [row] = await db.select().from(rfqs).where(eq(rfqs.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(rfqs).where(eq(rfqs.companyId, companyId)).orderBy(desc(rfqs.createdAt));
  }
  async create(data: typeof rfqs.$inferInsert) {
    const [row] = await db.insert(rfqs).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof rfqs.$inferInsert>) {
    const [row] = await db.update(rfqs).set(data).where(eq(rfqs.id, id)).returning();
    return row ?? null;
  }

  async updateStatusIf(id: string, fromStatus: string, toStatus: string) {
    const [row] = await db.update(rfqs)
      .set({ status: toStatus })
      .where(and(eq(rfqs.id, id), eq(rfqs.status, fromStatus)))
      .returning();
    return row ?? null;
  }
  async delete(id: string) {
    await db.delete(rfqs).where(eq(rfqs.id, id));
  }
  async createLines(lines: typeof rfqLines.$inferInsert[]) {
    return db.insert(rfqLines).values(lines).returning();
  }
  async findLinesByRfqId(rfqId: string) {
    return db.select().from(rfqLines).where(eq(rfqLines.rfqId, rfqId));
  }
  async createResponse(data: typeof rfqResponses.$inferInsert) {
    const [row] = await db.insert(rfqResponses).values(data).returning();
    return row;
  }
  async findResponsesByRfqId(rfqId: string) {
    return db.select().from(rfqResponses).where(eq(rfqResponses.rfqId, rfqId));
  }

  async findResponseByRfqAndSupplier(rfqId: string, supplierId: string) {
    const [row] = await db.select().from(rfqResponses).where(
      and(eq(rfqResponses.rfqId, rfqId), eq(rfqResponses.supplierId, supplierId)),
    ).limit(1);
    return row ?? null;
  }
  async findResponseById(id: string) {
    const [row] = await db.select().from(rfqResponses).where(eq(rfqResponses.id, id)).limit(1);
    return row ?? null;
  }
  async getNextNumber(companyId: string) {
    const result = await db.select({ maxNum: sql<string>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${rfqs.number}, '^RFQ-', '', 'g'), '')::int), 0)` }).from(rfqs).where(eq(rfqs.companyId, companyId));
    const nextNum = (Number(result[0]?.maxNum ?? 0) + 1).toString().padStart(6, "0");
    return `RFQ-${nextNum}`;
  }
}
