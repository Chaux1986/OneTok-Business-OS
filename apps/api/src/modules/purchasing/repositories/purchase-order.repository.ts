import { db, purchaseOrders, purchaseOrderLines } from "@onetok/db";
import { eq, and, desc, sql } from "drizzle-orm";

export class PurchaseOrderRepository {
  async findById(id: string) {
    const [row] = await db.select().from(purchaseOrders).where(eq(purchaseOrders.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(purchaseOrders).where(eq(purchaseOrders.companyId, companyId)).orderBy(desc(purchaseOrders.createdAt));
  }
  async findBySupplierId(supplierId: string, companyId: string) {
    return db.select().from(purchaseOrders).where(and(eq(purchaseOrders.supplierId, supplierId), eq(purchaseOrders.companyId, companyId))).orderBy(desc(purchaseOrders.createdAt));
  }
  async create(data: typeof purchaseOrders.$inferInsert) {
    const [row] = await db.insert(purchaseOrders).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof purchaseOrders.$inferInsert>) {
    const [row] = await db.update(purchaseOrders).set(data).where(eq(purchaseOrders.id, id)).returning();
    return row ?? null;
  }

  async updateStatusIf(id: string, fromStatus: string, toStatus: string) {
    const [row] = await db.update(purchaseOrders)
      .set({ status: toStatus })
      .where(and(eq(purchaseOrders.id, id), eq(purchaseOrders.status, fromStatus)))
      .returning();
    return row ?? null;
  }
  async createLines(lines: typeof purchaseOrderLines.$inferInsert[]) {
    return db.insert(purchaseOrderLines).values(lines).returning();
  }
  async findLinesByOrderId(orderId: string) {
    return db.select().from(purchaseOrderLines).where(eq(purchaseOrderLines.purchaseOrderId, orderId));
  }
  async getNextNumber(companyId: string) {
    const result = await db.select({ maxNum: sql<string>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${purchaseOrders.number}, '^PO-', '', 'g'), '')::int), 0)` }).from(purchaseOrders).where(eq(purchaseOrders.companyId, companyId));
    const nextNum = (Number(result[0]?.maxNum ?? 0) + 1).toString().padStart(6, "0");
    return `PO-${nextNum}`;
  }
}
