import {
  db,
  journalEntries,
  journalLines,
  invoices,
  bills,
  receipts,
  supplierPayments,
  creditNotes,
  debitNotes,
  vendorCredits,
  payRuns,
} from "@onetok/db";

import {
  eq,
  and,
  isNull,
  inArray,
  sql,
} from "drizzle-orm";


export class JournalReconciliationRepository {

  async findUnbalancedPostedEntries(companyId: string, limit = 50) {
    return db
      .select({
        id: journalEntries.id,
        number: journalEntries.number,
        date: journalEntries.date,
        type: journalEntries.type,
        net: sql<string>`SUM(${journalLines.debit}::numeric - ${journalLines.credit}::numeric)`,
      })
      .from(journalLines)
      .innerJoin(journalEntries, eq(journalLines.journalEntryId, journalEntries.id))
      .where(and(eq(journalEntries.companyId, companyId), eq(journalEntries.status, "posted")))
      .groupBy(journalEntries.id)
      .having(sql`ABS(SUM(${journalLines.debit}::numeric - ${journalLines.credit}::numeric)) > 0.0001`)
      .limit(limit);
  }

  async invoicesMissingJournalEntry(companyId: string) {
    const conditions = and(
      eq(invoices.companyId, companyId),
      inArray(invoices.status, ["posted", "paid", "overdue"]),
      isNull(invoices.journalEntryId),
    );
    const [count] = await db.select({ count: sql<number>`count(*)` }).from(invoices).where(conditions);
    const items = await db
      .select({ id: invoices.id, number: invoices.number, status: invoices.status })
      .from(invoices)
      .where(conditions)
      .limit(20);
    return { count: Number(count?.count ?? 0), items };
  }

  async billsMissingJournalEntry(companyId: string) {
    const conditions = and(
      eq(bills.companyId, companyId),
      inArray(bills.status, ["posted", "paid"]),
      isNull(bills.journalEntryId),
    );
    const [count] = await db.select({ count: sql<number>`count(*)` }).from(bills).where(conditions);
    const items = await db
      .select({ id: bills.id, number: bills.number, status: bills.status })
      .from(bills)
      .where(conditions)
      .limit(20);
    return { count: Number(count?.count ?? 0), items };
  }

  async receiptsMissingJournalEntry(companyId: string) {
    const conditions = and(eq(receipts.companyId, companyId), isNull(receipts.journalEntryId));
    const [count] = await db.select({ count: sql<number>`count(*)` }).from(receipts).where(conditions);
    const items = await db
      .select({ id: receipts.id, number: receipts.number })
      .from(receipts)
      .where(conditions)
      .limit(20);
    return { count: Number(count?.count ?? 0), items };
  }

  async supplierPaymentsMissingJournalEntry(companyId: string) {
    const conditions = and(eq(supplierPayments.companyId, companyId), isNull(supplierPayments.journalEntryId));
    const [count] = await db.select({ count: sql<number>`count(*)` }).from(supplierPayments).where(conditions);
    const items = await db
      .select({ id: supplierPayments.id, number: supplierPayments.number })
      .from(supplierPayments)
      .where(conditions)
      .limit(20);
    return { count: Number(count?.count ?? 0), items };
  }

  async creditNotesMissingJournalEntry(companyId: string) {
    const conditions = and(
      eq(creditNotes.companyId, companyId),
      eq(creditNotes.status, "posted"),
      isNull(creditNotes.journalEntryId),
    );
    const [count] = await db.select({ count: sql<number>`count(*)` }).from(creditNotes).where(conditions);
    const items = await db
      .select({ id: creditNotes.id, number: creditNotes.number, status: creditNotes.status })
      .from(creditNotes)
      .where(conditions)
      .limit(20);
    return { count: Number(count?.count ?? 0), items };
  }

  async debitNotesMissingJournalEntry(companyId: string) {
    const conditions = and(
      eq(debitNotes.companyId, companyId),
      eq(debitNotes.status, "posted"),
      isNull(debitNotes.journalEntryId),
    );
    const [count] = await db.select({ count: sql<number>`count(*)` }).from(debitNotes).where(conditions);
    const items = await db
      .select({ id: debitNotes.id, number: debitNotes.number, status: debitNotes.status })
      .from(debitNotes)
      .where(conditions)
      .limit(20);
    return { count: Number(count?.count ?? 0), items };
  }

  async vendorCreditsMissingJournalEntry(companyId: string) {
    const conditions = and(
      eq(vendorCredits.companyId, companyId),
      eq(vendorCredits.status, "posted"),
      isNull(vendorCredits.journalEntryId),
    );
    const [count] = await db.select({ count: sql<number>`count(*)` }).from(vendorCredits).where(conditions);
    const items = await db
      .select({ id: vendorCredits.id, number: vendorCredits.number, status: vendorCredits.status })
      .from(vendorCredits)
      .where(conditions)
      .limit(20);
    return { count: Number(count?.count ?? 0), items };
  }

  async payRunsMissingJournalEntry(companyId: string) {
    const conditions = and(
      eq(payRuns.companyId, companyId),
      isNull(payRuns.journalEntryId),
      sql`${payRuns.totalGross}::numeric > 0`,
    );
    const [count] = await db.select({ count: sql<number>`count(*)` }).from(payRuns).where(conditions);
    const items = await db
      .select({ id: payRuns.id, number: payRuns.number, status: payRuns.status })
      .from(payRuns)
      .where(conditions)
      .limit(20);
    return { count: Number(count?.count ?? 0), items };
  }
}
