import { db, billingInvoiceLines } from "@onetok/db";
import { eq, and } from "drizzle-orm";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export class BillingInvoiceLineRepository {
  async findByInvoiceIdInCompany(invoiceId: string, companyId: string) {
    return db
      .select()
      .from(billingInvoiceLines)
      .where(and(eq(billingInvoiceLines.invoiceId, invoiceId), eq(billingInvoiceLines.companyId, companyId)));
  }
  async create(data: typeof billingInvoiceLines.$inferInsert, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.insert(billingInvoiceLines).values(data).returning();
    return row;
  }
}
