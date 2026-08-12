import {
  db,
  invoices,
  customers,
  bills,
  suppliers,
  receipts,
  supplierPayments,
} from "@onetok/db";

import {
  eq,
  and,
  isNull,
  asc,
  sql,
} from "drizzle-orm";


export class OutstandingAccountRepository {

  async findOutstandingInvoices(companyId: string) {
    return db
      .select({
        id: invoices.id,
        number: invoices.number,
        date: invoices.date,
        dueDate: invoices.dueDate,
        customerId: invoices.customerId,
        customerName: customers.name,
        total: invoices.total,
        amountPaid: invoices.amountPaid,
        balance: sql<string>`${invoices.total}::numeric - ${invoices.amountPaid}::numeric`,
      })
      .from(invoices)
      .innerJoin(customers, eq(invoices.customerId, customers.id))
      .where(
        and(
          eq(invoices.companyId, companyId),
          isNull(invoices.voidedAt),
          sql`${invoices.total}::numeric - ${invoices.amountPaid}::numeric > 0.0001`,
        ),
      )
      .orderBy(asc(invoices.dueDate));
  }

  async findOutstandingBills(companyId: string) {
    return db
      .select({
        id: bills.id,
        number: bills.number,
        date: bills.date,
        dueDate: bills.dueDate,
        supplierId: bills.supplierId,
        supplierName: suppliers.name,
        total: bills.total,
        amountPaid: bills.amountPaid,
        balance: sql<string>`${bills.total}::numeric - ${bills.amountPaid}::numeric`,
      })
      .from(bills)
      .innerJoin(suppliers, eq(bills.supplierId, suppliers.id))
      .where(
        and(
          eq(bills.companyId, companyId),
          isNull(bills.voidedAt),
          sql`${bills.total}::numeric - ${bills.amountPaid}::numeric > 0.0001`,
        ),
      )
      .orderBy(asc(bills.dueDate));
  }

  async findReceiptsWithoutInvoice(companyId: string) {
    return db
      .select({
        id: receipts.id,
        number: receipts.number,
        date: receipts.date,
        amount: receipts.amount,
        reference: receipts.reference,
      })
      .from(receipts)
      .where(
        and(
          eq(receipts.companyId, companyId),
          isNull(receipts.invoiceId),
          isNull(receipts.voidedAt),
        ),
      );
  }

  async findSupplierPaymentsWithoutBill(companyId: string) {
    return db
      .select({
        id: supplierPayments.id,
        number: supplierPayments.number,
        date: supplierPayments.date,
        amount: supplierPayments.amount,
        reference: supplierPayments.reference,
      })
      .from(supplierPayments)
      .where(
        and(
          eq(supplierPayments.companyId, companyId),
          isNull(supplierPayments.billId),
          isNull(supplierPayments.voidedAt),
        ),
      );
  }

  async findOverpaidInvoices(companyId: string) {
    return db
      .select({
        id: invoices.id,
        number: invoices.number,
        date: invoices.date,
        customerId: invoices.customerId,
        customerName: customers.name,
        total: invoices.total,
        amountPaid: invoices.amountPaid,
        overpaid: sql<string>`${invoices.amountPaid}::numeric - ${invoices.total}::numeric`,
      })
      .from(invoices)
      .innerJoin(customers, eq(invoices.customerId, customers.id))
      .where(
        and(
          eq(invoices.companyId, companyId),
          isNull(invoices.voidedAt),
          sql`${invoices.amountPaid}::numeric > ${invoices.total}::numeric + 0.0001`,
        ),
      );
  }

  async findOverpaidBills(companyId: string) {
    return db
      .select({
        id: bills.id,
        number: bills.number,
        date: bills.date,
        supplierId: bills.supplierId,
        supplierName: suppliers.name,
        total: bills.total,
        amountPaid: bills.amountPaid,
        overpaid: sql<string>`${bills.amountPaid}::numeric - ${bills.total}::numeric`,
      })
      .from(bills)
      .innerJoin(suppliers, eq(bills.supplierId, suppliers.id))
      .where(
        and(
          eq(bills.companyId, companyId),
          isNull(bills.voidedAt),
          sql`${bills.amountPaid}::numeric > ${bills.total}::numeric + 0.0001`,
        ),
      );
  }
}
