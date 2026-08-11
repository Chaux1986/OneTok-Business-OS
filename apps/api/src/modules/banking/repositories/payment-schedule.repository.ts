import { db, paymentSchedules } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class PaymentScheduleRepository {
  async findById(id: string) {
    const [row] = await db.select().from(paymentSchedules).where(eq(paymentSchedules.id, id)).limit(1);
    return row ?? null;
  }

  async findByCompanyId(companyId: string) {
    return db.select().from(paymentSchedules).where(eq(paymentSchedules.companyId, companyId)).orderBy(desc(paymentSchedules.createdAt));
  }

  async findByStatus(companyId: string, status: string) {
    return db.select().from(paymentSchedules).where(and(eq(paymentSchedules.companyId, companyId), eq(paymentSchedules.status, status))).orderBy(desc(paymentSchedules.createdAt));
  }

  async create(data: typeof paymentSchedules.$inferInsert) {
    const [row] = await db.insert(paymentSchedules).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof paymentSchedules.$inferInsert>) {
    const [row] = await db.update(paymentSchedules).set(data).where(eq(paymentSchedules.id, id)).returning();
    return row ?? null;
  }

  async delete(id: string) {
    await db.delete(paymentSchedules).where(eq(paymentSchedules.id, id));
  }
}
