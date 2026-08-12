import { addDecimal } from "../money.js";

import type { OutstandingAccountRepository } from "../repositories/outstanding-account.repository.js";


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
    ] = await Promise.all([
      this.repo.findOutstandingInvoices(companyId),
      this.repo.findOutstandingBills(companyId),
      this.repo.findReceiptsWithoutInvoice(companyId),
      this.repo.findSupplierPaymentsWithoutBill(companyId),
      this.repo.findOverpaidInvoices(companyId),
      this.repo.findOverpaidBills(companyId),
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

    const unallocatedReceiptTotal = sumAmounts(unallocatedReceipts);
    const unallocatedPaymentTotal = sumAmounts(unallocatedSupplierPayments);
    const overpaidInvoiceTotal = sumOverpaid(overpaidInvoices);
    const overpaidBillTotal = sumOverpaid(overpaidBills);

    const issueCount =
      unallocatedReceipts.length +
      unallocatedSupplierPayments.length +
      overpaidInvoices.length +
      overpaidBills.length;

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
        issueCount,
        balanced: issueCount === 0,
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
