import { addDecimal, subDecimal, absDecimal, gtDecimal } from "../money.js";

import type { OutstandingAccountRepository } from "../repositories/outstanding-account.repository.js";


const AR_ACCOUNT_CODE = "1100";
const AP_ACCOUNT_CODE = "2000";
const VARIANCE_EPSILON = "0.0100";

const BUCKETS = ["current", "1_30", "31_60", "61_90", "90_plus"] as const;

type Bucket = (typeof BUCKETS)[number];

type OutstandingRow = {
  id: string;
  number: string;
  date: string;
  dueDate: string;
  partyId: string;
  partyName: string;
  total: string;
  amountPaid: string;
  balance: string;
};

type AgedItem = OutstandingRow & { bucket: Bucket };

function ageBucket(daysOverdue: number): Bucket {
  if (daysOverdue <= 0) return "current";
  if (daysOverdue <= 30) return "1_30";
  if (daysOverdue <= 60) return "31_60";
  if (daysOverdue <= 90) return "61_90";
  return "90_plus";
}

function daysBetween(asOf: Date, dueDate: string): number {
  return Math.floor((asOf.getTime() - new Date(`${dueDate}T00:00:00`).getTime()) / 86_400_000);
}

function emptyBuckets(): Record<Bucket, string> {
  return { current: "0", "1_30": "0", "31_60": "0", "61_90": "0", "90_plus": "0" };
}

function ageRows(rows: OutstandingRow[], asOf: Date): { items: AgedItem[]; buckets: Record<Bucket, string>; total: string; overdue: string } {
  const buckets = emptyBuckets();
  let total = "0";
  let overdue = "0";
  const items = rows.map((row) => {
    const bucket = ageBucket(daysBetween(asOf, row.dueDate));
    total = addDecimal(total, row.balance);
    if (bucket !== "current") overdue = addDecimal(overdue, row.balance);
    buckets[bucket] = addDecimal(buckets[bucket], row.balance);
    return { ...row, bucket };
  });
  return { items, buckets, total, overdue };
}

function sumAmounts(rows: Array<{ amount: string }>): string {
  return rows.reduce((total, row) => addDecimal(total, row.amount), "0");
}

function sumOverpaid(rows: Array<{ overpaid: string }>): string {
  return rows.reduce((total, row) => addDecimal(total, row.overpaid), "0");
}

function sumTotals(rows: Array<{ total: string }>): string {
  return rows.reduce((total, row) => addDecimal(total, row.total), "0");
}

function exceedsEpsilon(value: string): boolean {
  return gtDecimal(absDecimal(value), VARIANCE_EPSILON);
}


export class OutstandingAccountService {
  constructor(
    private readonly repo: OutstandingAccountRepository,
  ) {}

  async reconcile(companyId: string, asOfDate?: string) {
    const asOf = asOfDate ? new Date(`${asOfDate}T00:00:00`) : new Date();

    const [
      invoices,
      bills,
      unallocatedReceipts,
      unallocatedSupplierPayments,
      overpaidInvoices,
      overpaidBills,
      postedInvoices,
      postedBills,
      receiptsTotal,
      supplierPaymentsTotal,
      creditNotes,
      debitNotes,
      vendorCredits,
      arLedgerBalance,
      apLedgerBalance,
    ] = await Promise.all([
      this.repo.findOutstandingInvoices(companyId),
      this.repo.findOutstandingBills(companyId),
      this.repo.findReceiptsWithoutInvoice(companyId),
      this.repo.findSupplierPaymentsWithoutBill(companyId),
      this.repo.findOverpaidInvoices(companyId),
      this.repo.findOverpaidBills(companyId),
      this.repo.sumPostedInvoices(companyId),
      this.repo.sumPostedBills(companyId),
      this.repo.sumPostedReceipts(companyId),
      this.repo.sumPostedSupplierPayments(companyId),
      this.repo.findPostedCreditNotes(companyId),
      this.repo.findPostedDebitNotes(companyId),
      this.repo.findPostedVendorCredits(companyId),
      this.repo.findLedgerBalance(companyId, AR_ACCOUNT_CODE, true),
      this.repo.findLedgerBalance(companyId, AP_ACCOUNT_CODE, false),
    ]);

    const receivableRows: OutstandingRow[] = invoices.map((row) => ({
      id: row.id,
      number: row.number,
      date: row.date,
      dueDate: row.dueDate,
      partyId: row.customerId,
      partyName: row.customerName,
      total: row.total,
      amountPaid: row.amountPaid,
      balance: row.balance,
    }));

    const payableRows: OutstandingRow[] = bills.map((row) => ({
      id: row.id,
      number: row.number,
      date: row.date,
      dueDate: row.dueDate,
      partyId: row.supplierId,
      partyName: row.supplierName,
      total: row.total,
      amountPaid: row.amountPaid,
      balance: row.balance,
    }));

    const receivables = ageRows(receivableRows, asOf);
    const payables = ageRows(payableRows, asOf);

    const appliedCreditNotes = creditNotes.filter((note) => note.invoiceId);
    const unappliedCreditNotes = creditNotes.filter((note) => !note.invoiceId);
    const appliedVendorCredits = vendorCredits.filter((credit) => credit.billId);
    const unappliedVendorCredits = vendorCredits.filter((credit) => !credit.billId);

    const creditNotesTotal = sumTotals(creditNotes);
    const appliedCreditNotesTotal = sumTotals(appliedCreditNotes);
    const unappliedCreditNotesTotal = sumTotals(unappliedCreditNotes);
    const debitNotesTotal = sumTotals(debitNotes);
    const vendorCreditsTotal = sumTotals(vendorCredits);
    const appliedVendorCreditsTotal = sumTotals(appliedVendorCredits);
    const unappliedVendorCreditsTotal = sumTotals(unappliedVendorCredits);

    const expectedArBalance = subDecimal(
      addDecimal(subDecimal(postedInvoices.total, receiptsTotal), debitNotesTotal),
      creditNotesTotal,
    );
    const expectedApBalance = subDecimal(
      subDecimal(postedBills.total, supplierPaymentsTotal),
      vendorCreditsTotal,
    );

    const arVariance = subDecimal(arLedgerBalance, expectedArBalance);
    const apVariance = subDecimal(apLedgerBalance, expectedApBalance);
    const arMatches = !exceedsEpsilon(arVariance);
    const apMatches = !exceedsEpsilon(apVariance);

    const unallocatedReceiptTotal = sumAmounts(unallocatedReceipts);
    const unallocatedPaymentTotal = sumAmounts(unallocatedSupplierPayments);
    const overpaidInvoiceTotal = sumOverpaid(overpaidInvoices);
    const overpaidBillTotal = sumOverpaid(overpaidBills);

    const issueCount =
      unallocatedReceipts.length +
      unallocatedSupplierPayments.length +
      overpaidInvoices.length +
      overpaidBills.length;

    const ledgerMismatches = (arMatches ? 0 : 1) + (apMatches ? 0 : 1);

    return {
      checkedAt: new Date().toISOString(),
      asOfDate: asOf.toISOString().slice(0, 10),
      summary: {
        totalReceivable: receivables.total,
        totalPayable: payables.total,
        currentReceivable: receivables.buckets.current,
        overdueReceivable: receivables.overdue,
        currentPayable: payables.buckets.current,
        overduePayable: payables.overdue,
        unallocatedReceipts: unallocatedReceiptTotal,
        unallocatedSupplierPayments: unallocatedPaymentTotal,
        creditNotesApplied: appliedCreditNotesTotal,
        creditNotesUnapplied: unappliedCreditNotesTotal,
        debitNotes: debitNotesTotal,
        vendorCreditsApplied: appliedVendorCreditsTotal,
        vendorCreditsUnapplied: unappliedVendorCreditsTotal,
        arLedgerBalance,
        apLedgerBalance,
        arVariance,
        apVariance,
        issueCount,
        ledgerMismatches,
        balanced: issueCount === 0 && ledgerMismatches === 0,
      },
      receivables: {
        total: receivables.total,
        overdue: receivables.overdue,
        buckets: receivables.buckets,
        items: receivables.items,
      },
      payables: {
        total: payables.total,
        overdue: payables.overdue,
        buckets: payables.buckets,
        items: payables.items,
      },
      adjustments: {
        creditNotes: {
          total: creditNotesTotal,
          applied: { count: appliedCreditNotes.length, total: appliedCreditNotesTotal, items: appliedCreditNotes },
          unapplied: { count: unappliedCreditNotes.length, total: unappliedCreditNotesTotal, items: unappliedCreditNotes },
        },
        debitNotes: {
          total: debitNotesTotal,
          count: debitNotes.length,
          items: debitNotes,
        },
        vendorCredits: {
          total: vendorCreditsTotal,
          applied: { count: appliedVendorCredits.length, total: appliedVendorCreditsTotal, items: appliedVendorCredits },
          unapplied: { count: unappliedVendorCredits.length, total: unappliedVendorCreditsTotal, items: unappliedVendorCredits },
        },
      },
      glCrossCheck: {
        receivables: {
          ledgerBalance: arLedgerBalance,
          expectedBalance: expectedArBalance,
          variance: arVariance,
          matches: arMatches,
        },
        payables: {
          ledgerBalance: apLedgerBalance,
          expectedBalance: expectedApBalance,
          variance: apVariance,
          matches: apMatches,
        },
      },
      exceptions: {
        unallocatedReceipts: {
          count: unallocatedReceipts.length,
          total: unallocatedReceiptTotal,
          items: unallocatedReceipts,
        },
        unallocatedSupplierPayments: {
          count: unallocatedSupplierPayments.length,
          total: unallocatedPaymentTotal,
          items: unallocatedSupplierPayments,
        },
        overpaidInvoices: {
          count: overpaidInvoices.length,
          total: overpaidInvoiceTotal,
          items: overpaidInvoices,
        },
        overpaidBills: {
          count: overpaidBills.length,
          total: overpaidBillTotal,
          items: overpaidBills,
        },
      },
    };
  }
}
