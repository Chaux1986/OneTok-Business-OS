import { describe, expect, test } from "bun:test";
import { BadRequestError, NotFoundError } from "@onetok/shared";

import { InvoiceService } from "../modules/sales/services/invoice.service.js";
import { BillService } from "../modules/purchasing/services/bill.service.js";
import { CreditNoteService } from "../modules/sales/services/credit-note.service.js";
import { DebitNoteService } from "../modules/sales/services/debit-note.service.js";
import { VendorCreditService } from "../modules/purchasing/services/vendor-credit.service.js";

const COMPANY = "c1";
const USER = "u1";
const DOC_ID = "d1";

const ORIGINAL_LINES = [
  { accountId: "a1", debit: "1100.0000", credit: "0", description: "AR" },
  { accountId: "a2", debit: "0", credit: "1000.0000", description: "Revenue" },
  { accountId: "a3", debit: "0", credit: "100.0000", description: "GST" },
];

type DocLike = {
  id: string;
  companyId: string;
  status: string;
  number: string;
  amountPaid: string;
  journalEntryId: string | null;
  voidedAt: Date | null;
  voidedBy: string | null;
  voidReason: string | null;
};

function makeDoc(overrides: Partial<DocLike> = {}): DocLike {
  return {
    id: DOC_ID,
    companyId: COMPANY,
    status: "posted",
    number: "DOC-001",
    amountPaid: "0",
    journalEntryId: "je-original",
    voidedAt: null,
    voidedBy: null,
    voidReason: null,
    ...overrides,
  };
}

function makeDocRepo(doc: DocLike, linesMethod: string) {
  return {
    findById: async () => doc,
    withTransaction: async (fn: (tx: unknown) => Promise<unknown>) => fn("tx"),
    markVoided: async (id: string, data: { voidedBy: string; voidReason: string | null }) => {
      if (doc.status === "voided") return null;
      doc.status = "voided";
      doc.voidedBy = data.voidedBy;
      doc.voidReason = data.voidReason;
      return doc;
    },
    updateStatusIf: async (id: string, fromStatus: string, toStatus: string) => {
      if (doc.status !== fromStatus) return null;
      doc.status = toStatus;
      return doc;
    },
    [linesMethod]: async () => [],
  };
}

function makeJournalEntryRepo(entry: Record<string, unknown>, lines: Array<Record<string, unknown>>) {
  return {
    findById: async () => entry,
    findLinesByEntryId: async () => lines,
  };
}

function makePostingEngine() {
  const calls: Array<{ data: any; tx: unknown }> = [];
  return {
    calls,
    createAndPost: async (data: any, tx: unknown) => {
      calls.push({ data, tx });
      return { id: "je-reversal", ...data };
    },
  };
}

type ServiceBuilder = {
  name: string;
  voidType: string;
  linesMethod: string;
  hasPayments: boolean;
  build: (repo: unknown, engine: unknown, journalEntryRepo: unknown) => unknown;
  buildFallback: (repo: unknown) => unknown;
};

const SERVICES: ServiceBuilder[] = [
  {
    name: "invoice",
    voidType: "sales_void",
    linesMethod: "findLinesByInvoiceId",
    hasPayments: true,
    build: (repo, engine, journalEntryRepo) =>
      new InvoiceService(repo as never, {} as never, undefined, engine as never, journalEntryRepo as never),
    buildFallback: (repo) => new InvoiceService(repo as never, {} as never),
  },
  {
    name: "bill",
    voidType: "purchases_void",
    linesMethod: "findLinesByBillId",
    hasPayments: true,
    build: (repo, engine, journalEntryRepo) =>
      new BillService(repo as never, {} as never, undefined, engine as never, journalEntryRepo as never),
    buildFallback: (repo) => new BillService(repo as never, {} as never),
  },
  {
    name: "credit note",
    voidType: "credit_note_void",
    linesMethod: "findLinesByCreditNoteId",
    hasPayments: false,
    build: (repo, engine, journalEntryRepo) =>
      new CreditNoteService(repo as never, {} as never, undefined, engine as never, journalEntryRepo as never),
    buildFallback: (repo) => new CreditNoteService(repo as never, {} as never),
  },
  {
    name: "debit note",
    voidType: "debit_note_void",
    linesMethod: "findLinesByDebitNoteId",
    hasPayments: false,
    build: (repo, engine, journalEntryRepo) =>
      new DebitNoteService(repo as never, {} as never, undefined, engine as never, journalEntryRepo as never),
    buildFallback: (repo) => new DebitNoteService(repo as never, {} as never),
  },
  {
    name: "vendor credit",
    voidType: "vendor_credit_void",
    linesMethod: "findLinesByVendorCreditId",
    hasPayments: false,
    build: (repo, engine, journalEntryRepo) =>
      new VendorCreditService(repo as never, {} as never, {} as never, undefined, engine as never, journalEntryRepo as never),
    buildFallback: (repo) => new VendorCreditService(repo as never, {} as never, {} as never),
  },
];

describe("document void GL reversal", () => {
  for (const spec of SERVICES) {
    test(`${spec.name}: reversing a posted document swaps debit/credit lines and marks it voided`, async () => {
      const doc = makeDoc();
      const repo = makeDocRepo(doc, spec.linesMethod);
      const engine = makePostingEngine();
      const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
      const svc = spec.build(repo, engine, journalEntryRepo) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

      await svc.void(DOC_ID, COMPANY, USER, "recorded in error");

      expect(doc.status).toBe("voided");
      expect(doc.voidedBy).toBe(USER);
      expect(doc.voidReason).toBe("recorded in error");
      expect(engine.calls).toHaveLength(1);
      const call = engine.calls[0];
      expect(call.tx).toBe("tx");
      expect(call.data.type).toBe(spec.voidType);
      expect(call.data.reference).toBe("DOC-001");
      expect(call.data.description).toContain("JE-000001");
      expect(call.data.lines).toEqual([
        { accountId: "a1", debit: "0", credit: "1100.0000", description: "AR" },
        { accountId: "a2", debit: "1000.0000", credit: "0", description: "Revenue" },
        { accountId: "a3", debit: "100.0000", credit: "0", description: "GST" },
      ]);
    });

    test(`${spec.name}: rejects when already voided`, async () => {
      const doc = makeDoc({ status: "voided" });
      const repo = makeDocRepo(doc, spec.linesMethod);
      const engine = makePostingEngine();
      const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
      const svc = spec.build(repo, engine, journalEntryRepo) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

      await expect(svc.void(DOC_ID, COMPANY, USER, "oops")).rejects.toBeInstanceOf(BadRequestError);
      expect(engine.calls).toHaveLength(0);
    });

    if (spec.hasPayments) {
      test(`${spec.name}: rejects voiding a document that has payments applied`, async () => {
        const doc = makeDoc({ status: "posted", amountPaid: "100.0000" });
        const repo = makeDocRepo(doc, spec.linesMethod);
        const engine = makePostingEngine();
        const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
        const svc = spec.build(repo, engine, journalEntryRepo) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

        await expect(svc.void(DOC_ID, COMPANY, USER, "oops")).rejects.toThrow("payments applied");
        expect(engine.calls).toHaveLength(0);
        expect(doc.status).not.toBe("voided");
      });
    }

    test(`${spec.name}: rejects a posted document with no journal entry`, async () => {
      const doc = makeDoc({ journalEntryId: null });
      const repo = makeDocRepo(doc, spec.linesMethod);
      const engine = makePostingEngine();
      const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
      const svc = spec.build(repo, engine, journalEntryRepo) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

      await expect(svc.void(DOC_ID, COMPANY, USER, "oops")).rejects.toThrow("no journal entry");
      expect(engine.calls).toHaveLength(0);
    });

    test(`${spec.name}: rejects when the original journal entry is not posted`, async () => {
      const doc = makeDoc();
      const repo = makeDocRepo(doc, spec.linesMethod);
      const engine = makePostingEngine();
      const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "draft" }, ORIGINAL_LINES);
      const svc = spec.build(repo, engine, journalEntryRepo) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

      await expect(svc.void(DOC_ID, COMPANY, USER, "oops")).rejects.toThrow("not posted");
      expect(engine.calls).toHaveLength(0);
      expect(doc.status).not.toBe("voided");
    });

    test(`${spec.name}: rejecting an unposted (draft) document just marks it voided`, async () => {
      const doc = makeDoc({ status: "draft" });
      const repo = makeDocRepo(doc, spec.linesMethod);
      const engine = makePostingEngine();
      const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
      const svc = spec.build(repo, engine, journalEntryRepo) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

      await svc.void(DOC_ID, COMPANY, USER, "draft mistake");

      expect(doc.status).toBe("voided");
      expect(engine.calls).toHaveLength(0);
    });

    test(`${spec.name}: falls back to a draft-only status flip without engine dependencies`, async () => {
      const doc = makeDoc({ status: "draft" });
      const repo = makeDocRepo(doc, spec.linesMethod);
      const svc = spec.buildFallback(repo) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

      await svc.void(DOC_ID, COMPANY, USER, "draft mistake");
      expect(doc.status).toBe("voided");

      doc.status = "posted";
      await expect(svc.void(DOC_ID, COMPANY, USER, "nope")).rejects.toThrow("Only draft");
    });

    test(`${spec.name}: rejects a document from another company`, async () => {
      const doc = makeDoc({ companyId: "other" });
      const repo = makeDocRepo(doc, spec.linesMethod);
      const engine = makePostingEngine();
      const journalEntryRepo = makeJournalEntryRepo({ id: "je-original", number: "JE-000001", status: "posted" }, ORIGINAL_LINES);
      const svc = spec.build(repo, engine, journalEntryRepo) as { void: (id: string, companyId: string, userId: string, reason?: string) => Promise<unknown> };

      await expect(svc.void(DOC_ID, COMPANY, USER, "oops")).rejects.toBeInstanceOf(NotFoundError);
      expect(engine.calls).toHaveLength(0);
    });
  }
});
