import type { JournalReconciliationRepository } from "../repositories/journal-reconciliation.repository.js";


export class JournalReconciliationService {
  constructor(
    private readonly repo: JournalReconciliationRepository,
  ) {}

  async reconcile(companyId: string) {
    const [
      unbalancedEntries,
      invoices,
      bills,
      receipts,
      supplierPayments,
      creditNotes,
      debitNotes,
      vendorCredits,
      payRuns,
    ] = await Promise.all([
      this.repo.findUnbalancedPostedEntries(companyId),
      this.repo.invoicesMissingJournalEntry(companyId),
      this.repo.billsMissingJournalEntry(companyId),
      this.repo.receiptsMissingJournalEntry(companyId),
      this.repo.supplierPaymentsMissingJournalEntry(companyId),
      this.repo.creditNotesMissingJournalEntry(companyId),
      this.repo.debitNotesMissingJournalEntry(companyId),
      this.repo.vendorCreditsMissingJournalEntry(companyId),
      this.repo.payRunsMissingJournalEntry(companyId),
    ]);

    const documentsMissingJournalEntry = [
      { key: "invoices", ...invoices },
      { key: "bills", ...bills },
      { key: "receipts", ...receipts },
      { key: "supplier_payments", ...supplierPayments },
      { key: "credit_notes", ...creditNotes },
      { key: "debit_notes", ...debitNotes },
      { key: "vendor_credits", ...vendorCredits },
      { key: "pay_runs", ...payRuns },
    ];

    const missingCount = documentsMissingJournalEntry.reduce((sum, group) => sum + group.count, 0);

    return {
      checkedAt: new Date().toISOString(),
      summary: {
        unbalancedEntries: unbalancedEntries.length,
        documentsMissingJournalEntry: missingCount,
        balanced: unbalancedEntries.length === 0 && missingCount === 0,
      },
      unbalancedEntries,
      documentsMissingJournalEntry,
    };
  }
}
