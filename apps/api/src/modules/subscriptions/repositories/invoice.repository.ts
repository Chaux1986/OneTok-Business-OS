import { db, billingInvoices } from "@onetok/db";
import { eq, and, desc, count } from "drizzle-orm";

export class BillingInvoiceRepository {
  async findById(id: string) {
    const [row] = await db.select().from(billingInvoices).where(eq(billingInvoices.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(billingInvoices).where(eq(billingInvoices.companyId, companyId)).orderBy(desc(billingInvoices.createdAt));
  }
  async findBySubscriptionIdInCompany(subscriptionId: string, companyId: string) {
    return db.select().from(billingInvoices).where(and(eq(billingInvoices.subscriptionId, subscriptionId), eq(billingInvoices.companyId, companyId))).orderBy(desc(billingInvoices.createdAt));
  }
  async findBySubscriptionIdInPeriod(subscriptionId: string, period: string) {
    const [row] = await db
      .select()
      .from(billingInvoices)
      .where(and(eq(billingInvoices.subscriptionId, subscriptionId), eq(billingInvoices.billingPeriod, period)))
      .limit(1);
    return row ?? null;
  }
  async countByCompanyId(companyId: string) {
    const [row] = await db
      .select({ value: count() })
      .from(billingInvoices)
      .where(eq(billingInvoices.companyId, companyId));
    return Number(row?.value ?? 0);
  }
  async create(data: typeof billingInvoices.$inferInsert) {
    const [row] = await db.insert(billingInvoices).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof billingInvoices.$inferInsert>) {
    const [row] = await db.update(billingInvoices).set(data).where(eq(billingInvoices.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(billingInvoices).where(eq(billingInvoices.id, id)).returning();
    return row ?? null;
  }
}
