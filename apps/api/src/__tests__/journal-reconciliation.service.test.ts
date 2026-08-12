import { describe, expect, test } from "bun:test";

import { JournalReconciliationService } from "../modules/accounting/services/journal-reconciliation.service.js";

type Group = { count: number; items: Array<Record<string, unknown>> };

function makeRepo(overrides: Record<string, unknown> = {}): { [key: string]: (...args: any[]) => Promise<unknown> } {
  const zero: Group = { count: 0, items: [] };
  return {
    findUnbalancedPostedEntries: async () => [],
    invoicesMissingJournalEntry: async () => zero,
    billsMissingJournalEntry: async () => zero,
    receiptsMissingJournalEntry: async () => zero,
    supplierPaymentsMissingJournalEntry: async () => zero,
    creditNotesMissingJournalEntry: async () => zero,
    debitNotesMissingJournalEntry: async () => zero,
    vendorCreditsMissingJournalEntry: async () => zero,
    payRunsMissingJournalEntry: async () => zero,
    ...overrides,
  };
}

describe("JournalReconciliationService", () => {
  test("reports balanced when there are no issues", async () => {
    const svc = new JournalReconciliationService(makeRepo() as never);
    const result = await svc.reconcile("c1");
    expect(result.summary).toEqual({ unbalancedEntries: 0, documentsMissingJournalEntry: 0, balanced: true });
    expect(result.documentsMissingJournalEntry).toHaveLength(8);
  });

  test("flags posted journal entries that are unbalanced", async () => {
    const svc = new JournalReconciliationService(
      makeRepo({
        findUnbalancedPostedEntries: async () => [
          { id: "je1", number: "JE-000001", type: "sales", net: "10.0000" },
          { id: "je2", number: "JE-000002", type: "purchases", net: "-5.0000" },
        ],
      }) as never,
    );
    const result = await svc.reconcile("c1");
    expect(result.summary.unbalancedEntries).toBe(2);
    expect(result.summary.balanced).toBe(false);
  });

  test("groups documents missing a journal entry by type", async () => {
    const svc = new JournalReconciliationService(
      makeRepo({
        invoicesMissingJournalEntry: async () => ({ count: 1, items: [{ id: "inv1", number: "INV-000001", status: "posted" }] }),
        payRunsMissingJournalEntry: async () => ({ count: 3, items: [] }),
      }) as never,
    );
    const result = await svc.reconcile("c1");
    expect(result.summary.documentsMissingJournalEntry).toBe(4);
    expect(result.summary.balanced).toBe(false);
    expect(result.documentsMissingJournalEntry).toEqual(expect.arrayContaining([
      expect.objectContaining({ key: "invoices", count: 1, items: [{ id: "inv1", number: "INV-000001", status: "posted" }] }),
      expect.objectContaining({ key: "pay_runs", count: 3 }),
    ]));
  });
});
