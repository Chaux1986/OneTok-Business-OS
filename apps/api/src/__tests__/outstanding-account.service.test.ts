import { describe, expect, test } from "bun:test";

import { OutstandingAccountService } from "../modules/accounting/services/outstanding-account.service.js";

const INVOICE_ROW = {
  id: "inv1",
  number: "INV-000001",
  date: "2026-06-01",
  dueDate: "2026-06-30",
  customerId: "cust1",
  customerName: "Acme Corp",
  total: "1000.0000",
  amountPaid: "400.0000",
  balance: "600.0000",
};

const BILL_ROW = {
  id: "bill1",
  number: "BILL-000001",
  date: "2026-05-01",
  dueDate: "2026-05-31",
  supplierId: "sup1",
  supplierName: "Widgets Co",
  total: "500.0000",
  amountPaid: "0",
  balance: "500.0000",
};

function makeRepo(overrides: Record<string, unknown> = {}) {
  return {
    findOutstandingInvoices: async () => [],
    findOutstandingBills: async () => [],
    findReceiptsWithoutInvoice: async () => [],
    findSupplierPaymentsWithoutBill: async () => [],
    findOverpaidInvoices: async () => [],
    findOverpaidBills: async () => [],
    ...overrides,
  };
}

describe("OutstandingAccountService", () => {
  test("reports balanced when there are no outstanding issues", async () => {
    const svc = new OutstandingAccountService(makeRepo() as never);
    const result = await svc.reconcile("c1", "2026-07-01");
    expect(result.summary.balanced).toBe(true);
    expect(result.summary.issueCount).toBe(0);
    expect(result.summary.totalReceivable).toBe("0");
    expect(result.summary.totalPayable).toBe("0");
    expect(result.receivables.items).toHaveLength(0);
  });

  test("ages receivables into buckets by due date", async () => {
    const svc = new OutstandingAccountService(
      makeRepo({
        findOutstandingInvoices: async () => [INVOICE_ROW],
      }) as never,
    );
    const result = await svc.reconcile("c1", "2026-07-01");
    expect(result.receivables.total).toBe("600.0000");
    expect(result.receivables.items[0].bucket).toBe("1_30");
    expect(result.receivables.buckets).toEqual({
      current: "0",
      "1_30": "600.0000",
      "31_60": "0",
      "61_90": "0",
      "90_plus": "0",
    });
    expect(result.receivables.overdue).toBe("600.0000");
    expect(result.payables.total).toBe("0");
  });

  test("ages payables and marks overdue beyond 90 days", async () => {
    const svc = new OutstandingAccountService(
      makeRepo({
        findOutstandingBills: async () => [BILL_ROW],
      }) as never,
    );
    const result = await svc.reconcile("c1", "2026-09-15");
    expect(result.payables.total).toBe("500.0000");
    expect(result.payables.items[0].bucket).toBe("90_plus");
    expect(result.payables.buckets["90_plus"]).toBe("500.0000");
    expect(result.payables.overdue).toBe("500.0000");
  });

  test("flags unallocated receipts and supplier payments", async () => {
    const svc = new OutstandingAccountService(
      makeRepo({
        findReceiptsWithoutInvoice: async () => [
          { id: "rec1", number: "RC-000001", date: "2026-06-15", amount: "250.0000", reference: null },
        ],
        findSupplierPaymentsWithoutBill: async () => [
          { id: "pay1", number: "SP-000001", date: "2026-06-20", amount: "75.0000", reference: null },
        ],
      }) as never,
    );
    const result = await svc.reconcile("c1", "2026-07-01");
    expect(result.summary.unallocatedReceipts).toBe("250.0000");
    expect(result.summary.unallocatedSupplierPayments).toBe("75.0000");
    expect(result.summary.balanced).toBe(false);
    expect(result.summary.issueCount).toBe(2);
    expect(result.exceptions.unallocatedReceipts.count).toBe(1);
    expect(result.exceptions.unallocatedSupplierPayments.count).toBe(1);
  });

  test("flags overpaid invoices and bills", async () => {
    const svc = new OutstandingAccountService(
      makeRepo({
        findOverpaidInvoices: async () => [
          { ...INVOICE_ROW, overpaid: "50.0000" },
        ],
        findOverpaidBills: async () => [
          { ...BILL_ROW, overpaid: "10.0000" },
        ],
      }) as never,
    );
    const result = await svc.reconcile("c1", "2026-07-01");
    expect(result.exceptions.overpaidInvoices.total).toBe("50.0000");
    expect(result.exceptions.overpaidBills.total).toBe("10.0000");
    expect(result.summary.balanced).toBe(false);
  });

  test("combines all totals in the summary", async () => {
    const svc = new OutstandingAccountService(
      makeRepo({
        findOutstandingInvoices: async () => [INVOICE_ROW],
        findOutstandingBills: async () => [BILL_ROW],
        findReceiptsWithoutInvoice: async () => [
          { id: "rec1", number: "RC-000001", date: "2026-06-15", amount: "250.0000", reference: null },
        ],
      }) as never,
    );
    const result = await svc.reconcile("c1", "2026-07-01");
    expect(result.summary.totalReceivable).toBe("600.0000");
    expect(result.summary.totalPayable).toBe("500.0000");
    expect(result.summary.issueCount).toBe(1);
  });
});
