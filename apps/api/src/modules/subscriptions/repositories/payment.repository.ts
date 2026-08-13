import { db, payments } from "@onetok/db";
import { eq, and, desc, sql } from "drizzle-orm";

export class PaymentRepository {
  async findById(id: string) {
    const [row] = await db.select().from(payments).where(eq(payments.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(payments).where(eq(payments.companyId, companyId)).orderBy(desc(payments.createdAt));
  }
  async findByInvoiceIdInCompany(invoiceId: string, companyId: string) {
    return db.select().from(payments).where(and(eq(payments.invoiceId, invoiceId), eq(payments.companyId, companyId))).orderBy(desc(payments.createdAt));
  }
  async sumCompletedByInvoiceId(invoiceId: string) {
    const [row] = await db
      .select({ total: sql<string>`coalesce(sum(${payments.amount}), '0')` })
      .from(payments)
      .where(and(eq(payments.invoiceId, invoiceId), eq(payments.status, "completed")));
    return row?.total ?? "0";
  }
  async create(data: typeof payments.$inferInsert) {
    const [row] = await db.insert(payments).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof payments.$inferInsert>) {
    const [row] = await db.update(payments).set(data).where(eq(payments.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(payments).where(eq(payments.id, id)).returning();
    return row ?? null;
  }
}
