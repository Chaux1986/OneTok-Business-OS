import { db, salesOrders, salesOrderLines } from "@onetok/db";
import { eq, and, desc, sql } from "drizzle-orm";

export class SalesOrderRepository {
  async findById(id: string) {
    const [row] = await db.select().from(salesOrders).where(eq(salesOrders.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(salesOrders).where(eq(salesOrders.companyId, companyId)).orderBy(desc(salesOrders.createdAt));
  }

  async findByCustomerId(customerId: string, companyId: string) {
    return db.select().from(salesOrders)
      .where(and(eq(salesOrders.customerId, customerId), eq(salesOrders.companyId, companyId)))
      .orderBy(desc(salesOrders.createdAt));
  }
  async create(data: typeof salesOrders.$inferInsert) {
    const [row] = await db.insert(salesOrders).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof salesOrders.$inferInsert>) {
    const [row] = await db.update(salesOrders).set(data).where(eq(salesOrders.id, id)).returning();
    return row ?? null;
  }
  async updateStatusIf(id: string, fromStatus: string, toStatus: string) {
    const [row] = await db.update(salesOrders)
      .set({ status: toStatus })
      .where(and(eq(salesOrders.id, id), eq(salesOrders.status, fromStatus)))
      .returning();
    return row ?? null;
  }
  async createLines(lines: typeof salesOrderLines.$inferInsert[]) {
    return db.insert(salesOrderLines).values(lines).returning();
  }
  async findLinesByOrderId(orderId: string) {
    return db.select().from(salesOrderLines).where(eq(salesOrderLines.salesOrderId, orderId));
  }
  async getNextNumber(companyId: string) {
    const result = await db.select({ maxNum: sql<string>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${salesOrders.number}, '^SO-', '', 'g'), '')::int), 0)` }).from(salesOrders).where(eq(salesOrders.companyId, companyId));
    const nextNum = (Number(result[0]?.maxNum ?? 0) + 1).toString().padStart(6, "0");
    return `SO-${nextNum}`;
  }
}
