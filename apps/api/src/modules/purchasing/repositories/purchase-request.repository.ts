import { db, purchaseRequests, purchaseRequestLines } from "@onetok/db";
import { eq, and, desc, sql } from "drizzle-orm";

export class PurchaseRequestRepository {
  async findById(id: string) {
    const [row] = await db.select().from(purchaseRequests).where(eq(purchaseRequests.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(purchaseRequests).where(eq(purchaseRequests.companyId, companyId)).orderBy(desc(purchaseRequests.createdAt));
  }
  async findByStatus(companyId: string, status: string) {
    return db.select().from(purchaseRequests).where(and(eq(purchaseRequests.companyId, companyId), eq(purchaseRequests.status, status))).orderBy(desc(purchaseRequests.createdAt));
  }
  async create(data: typeof purchaseRequests.$inferInsert) {
    const [row] = await db.insert(purchaseRequests).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof purchaseRequests.$inferInsert>) {
    const [row] = await db.update(purchaseRequests).set(data).where(eq(purchaseRequests.id, id)).returning();
    return row ?? null;
  }

  async updateStatusIf(id: string, fromStatus: string, toStatus: string) {
    const [row] = await db.update(purchaseRequests)
      .set({ status: toStatus })
      .where(and(eq(purchaseRequests.id, id), eq(purchaseRequests.status, fromStatus)))
      .returning();
    return row ?? null;
  }
  async delete(id: string) {
    await db.delete(purchaseRequests).where(eq(purchaseRequests.id, id));
  }
  async createLines(lines: typeof purchaseRequestLines.$inferInsert[]) {
    return db.insert(purchaseRequestLines).values(lines).returning();
  }
  async findLinesByRequestId(requestId: string) {
    return db.select().from(purchaseRequestLines).where(eq(purchaseRequestLines.purchaseRequestId, requestId));
  }
  async getNextNumber(companyId: string) {
    const result = await db.select({ maxNum: sql<string>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${purchaseRequests.number}, '^PR-', '', 'g'), '')::int), 0)` }).from(purchaseRequests).where(eq(purchaseRequests.companyId, companyId));
    const nextNum = (Number(result[0]?.maxNum ?? 0) + 1).toString().padStart(6, "0");
    return `PR-${nextNum}`;
  }
}
