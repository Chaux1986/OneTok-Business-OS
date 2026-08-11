import { db, customers, invoices } from "@onetok/db";
import { eq, and, sql, not, inArray } from "drizzle-orm";

export type CustomerCreditLimitRow = {
  id: string;
  code: string;
  name: string;
  creditLimit: string;
  outstandingBalance: string;
};

const PAID_STATUSES: string[] = ["paid", "cancelled"];

export class CustomerCreditLimitRepository {
  async findByCompanyId(companyId: string): Promise<CustomerCreditLimitRow[]> {
    const activeInvoices = db.$with("active_invoices").as(
      db
        .select({
          customerId: invoices.customerId,
          outstanding: sql<string>`COALESCE(SUM(CAST(${invoices.total} AS DECIMAL(19,4)) - CAST(${invoices.amountPaid} AS DECIMAL(19,4))), 0)`.as("outstanding"),
        })
        .from(invoices)
        .where(
          and(
            eq(invoices.companyId, companyId),
            not(inArray(invoices.status, PAID_STATUSES)),
          ),
        )
        .groupBy(invoices.customerId),
    );

    const rows = await db
      .with(activeInvoices)
      .select({
        id: customers.id,
        code: customers.code,
        name: customers.name,
        creditLimit: customers.creditLimit,
        outstandingBalance: sql<string>`COALESCE(active_invoices.outstanding, '0')`,
      })
      .from(customers)
      .leftJoin(activeInvoices, eq(customers.id, activeInvoices.customerId))
      .where(eq(customers.companyId, companyId))
      .orderBy(customers.code);

    return rows.map((r) => ({
      ...r,
      creditLimit: r.creditLimit ?? "0",
      outstandingBalance: r.outstandingBalance ?? "0",
    }));
  }

  async updateCreditLimit(customerId: string, creditLimit: string) {
    const [row] = await db
      .update(customers)
      .set({ creditLimit })
      .where(eq(customers.id, customerId))
      .returning({ id: customers.id, creditLimit: customers.creditLimit });
    return row ?? null;
  }
}
