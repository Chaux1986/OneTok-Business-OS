import { db, billingInvoiceLines } from "@onetok/db";
import { eq, and } from "drizzle-orm";

export class BillingInvoiceLineRepository {
  async findByInvoiceIdInCompany(invoiceId: string, companyId: string) {
    return db
      .select()
      .from(billingInvoiceLines)
      .where(and(eq(billingInvoiceLines.invoiceId, invoiceId), eq(billingInvoiceLines.companyId, companyId)));
  }
  async create(data: typeof billingInvoiceLines.$inferInsert) {
    const [row] = await db.insert(billingInvoiceLines).values(data).returning();
    return row;
  }
}
