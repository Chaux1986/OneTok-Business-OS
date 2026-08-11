import { db, workOrders, billOfMaterials } from "@onetok/db";
import { eq, desc, sql } from "drizzle-orm";

export class WorkOrderRepository {
  async findById(id: string) {
    const [row] = await db.select().from(workOrders).where(eq(workOrders.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(workOrders).where(eq(workOrders.companyId, companyId)).orderBy(desc(workOrders.createdAt));
  }
  async create(data: typeof workOrders.$inferInsert) {
    const [row] = await db.insert(workOrders).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof workOrders.$inferInsert>) {
    const [row] = await db.update(workOrders).set(data).where(eq(workOrders.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    await db.delete(workOrders).where(eq(workOrders.id, id));
  }
  async getNextNumber(companyId: string) {
    const result = await db.select({ maxNum: sql<string>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${workOrders.number}, '^WO-', '', 'g'), '')::int), 0)` }).from(workOrders).where(eq(workOrders.companyId, companyId));
    const nextNum = (Number(result[0]?.maxNum ?? 0) + 1).toString().padStart(6, "0");
    return `WO-${nextNum}`;
  }
  async findBomByWorkOrderId(workOrderId: string) {
    return db.select().from(billOfMaterials).where(eq(billOfMaterials.workOrderId, workOrderId)).orderBy(billOfMaterials.createdAt);
  }
  async createBomItem(data: typeof billOfMaterials.$inferInsert) {
    const [row] = await db.insert(billOfMaterials).values(data).returning();
    return row;
  }
  async updateBomItem(id: string, data: Partial<typeof billOfMaterials.$inferInsert>) {
    const [row] = await db.update(billOfMaterials).set(data).where(eq(billOfMaterials.id, id)).returning();
    return row ?? null;
  }
  async deleteBomItem(id: string) {
    await db.delete(billOfMaterials).where(eq(billOfMaterials.id, id));
  }
}
