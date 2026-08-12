import {
  db,
  invoices,
  customers,
  bills,
  suppliers,
  receipts,
  supplierPayments,
  creditNotes,
  debitNotes,
  vendorCredits,
  accounts,
  journalEntries,
  journalLines,
} from "@onetok/db";

import {
  eq,
  and,
  isNull,
  inArray,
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

  async sumPostedInvoices(companyId: string) {
    const [row] = await db
      .select({
        total: sql<string>`COALESCE(SUM(${invoices.total}::numeric), 0)`,
        amountPaid: sql<string>`COALESCE(SUM(${invoices.amountPaid}::numeric), 0)`,
      })
      .from(invoices)
      .where(
        and(
          eq(invoices.companyId, companyId),
          inArray(invoices.status, ["posted", "paid", "overdue"]),
          isNull(invoices.voidedAt),
        ),
      );
    return { total: row?.total ?? "0", amountPaid: row?.amountPaid ?? "0" };
  }

  async sumPostedBills(companyId: string) {
    const [row] = await db
      .select({
        total: sql<string>`COALESCE(SUM(${bills.total}::numeric), 0)`,
        amountPaid: sql<string>`COALESCE(SUM(${bills.amountPaid}::numeric), 0)`,
      })
      .from(bills)
      .where(
        and(
          eq(bills.companyId, companyId),
          inArray(bills.status, ["posted", "paid"]),
          isNull(bills.voidedAt),
        ),
      );
    return { total: row?.total ?? "0", amountPaid: row?.amountPaid ?? "0" };
  }

  async sumPostedReceipts(companyId: string) {
    const [row] = await db
      .select({ amount: sql<string>`COALESCE(SUM(${receipts.amount}::numeric), 0)` })
      .from(receipts)
      .where(and(eq(receipts.companyId, companyId), isNull(receipts.voidedAt)));
    return row?.amount ?? "0";
  }

  async sumPostedSupplierPayments(companyId: string) {
    const [row] = await db
      .select({ amount: sql<string>`COALESCE(SUM(${supplierPayments.amount}::numeric), 0)` })
      .from(supplierPayments)
      .where(and(eq(supplierPayments.companyId, companyId), isNull(supplierPayments.voidedAt)));
    return row?.amount ?? "0";
  }

  async findPostedCreditNotes(companyId: string) {
    return db
      .select({
        id: creditNotes.id,
        number: creditNotes.number,
        date: creditNotes.date,
        customerId: creditNotes.customerId,
        customerName: customers.name,
        invoiceId: creditNotes.invoiceId,
        total: creditNotes.total,
      })
      .from(creditNotes)
      .innerJoin(customers, eq(creditNotes.customerId, customers.id))
      .where(
        and(
          eq(creditNotes.companyId, companyId),
          eq(creditNotes.status, "posted"),
          isNull(creditNotes.voidedAt),
        ),
      );
  }

  async findPostedDebitNotes(companyId: string) {
    return db
      .select({
        id: debitNotes.id,
        number: debitNotes.number,
        date: debitNotes.date,
        customerId: debitNotes.customerId,
        customerName: customers.name,
        total: debitNotes.total,
      })
      .from(debitNotes)
      .innerJoin(customers, eq(debitNotes.customerId, customers.id))
      .where(
        and(
          eq(debitNotes.companyId, companyId),
          eq(debitNotes.status, "posted"),
          isNull(debitNotes.voidedAt),
        ),
      );
  }

  async findPostedVendorCredits(companyId: string) {
    return db
      .select({
        id: vendorCredits.id,
        number: vendorCredits.number,
        date: vendorCredits.date,
        supplierId: vendorCredits.supplierId,
        supplierName: suppliers.name,
        billId: vendorCredits.billId,
        total: vendorCredits.total,
      })
      .from(vendorCredits)
      .innerJoin(suppliers, eq(vendorCredits.supplierId, suppliers.id))
      .where(
        and(
          eq(vendorCredits.companyId, companyId),
          eq(vendorCredits.status, "posted"),
          isNull(vendorCredits.voidedAt),
        ),
      );
  }

  async findLedgerBalance(companyId: string, accountCode: string, debitNormal: boolean) {
    const balanceExpr = debitNormal
      ? sql<string>`COALESCE(SUM(${journalLines.debit}::numeric - ${journalLines.credit}::numeric), 0)`
      : sql<string>`COALESCE(SUM(${journalLines.credit}::numeric - ${journalLines.debit}::numeric), 0)`;
    const [row] = await db
      .select({ balance: balanceExpr })
      .from(journalLines)
      .innerJoin(journalEntries, eq(journalLines.journalEntryId, journalEntries.id))
      .innerJoin(accounts, eq(journalLines.accountId, accounts.id))
      .where(
        and(
          eq(journalEntries.companyId, companyId),
          eq(journalEntries.status, "posted"),
          eq(accounts.code, accountCode),
        ),
      );
    return row?.balance ?? "0";
  }
}
