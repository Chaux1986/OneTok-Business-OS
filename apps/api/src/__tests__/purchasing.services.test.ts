import { describe, expect, test } from "bun:test";
import { BadRequestError, ConflictError, NotFoundError } from "@onetok/shared";

import { BillService } from "../modules/purchasing/services/bill.service.js";
import { PurchaseOrderService } from "../modules/purchasing/services/purchase-order.service.js";
import { VendorCreditService } from "../modules/purchasing/services/vendor-credit.service.js";
import { SupplierPaymentService } from "../modules/purchasing/services/supplier-payment.service.js";
import { PurchaseRequestService } from "../modules/purchasing/services/purchase-request.service.js";
import { GoodsReceivedNoteService } from "../modules/purchasing/services/goods-received-note.service.js";
import { RfqService } from "../modules/purchasing/services/rfq.service.js";
import { SupplierEvaluationService } from "../modules/purchasing/services/supplier-evaluation.service.js";
import { ApprovalWorkflowService } from "../modules/purchasing/services/approval-workflow.service.js";

import { UpdateVendorCreditDto } from "../modules/purchasing/dto/vendor-credit.dto.js";
import { UpdateApprovalWorkflowDto, SubmitForApprovalDto } from "../modules/purchasing/dto/approval-workflow.dto.js";
import { UpdateSupplierDto } from "../modules/purchasing/dto/supplier.dto.js";
import { CreateBillDto, CreateSupplierPaymentDto } from "../modules/purchasing/dto/bill.dto.js";
import { CreatePurchaseOrderDto } from "../modules/purchasing/dto/purchase.dto.js";
import { CreateRfqDto, CreateRfqResponseDto } from "../modules/purchasing/dto/rfq.dto.js";

const COMPANY = "c1";
const OTHER_COMPANY = "c2";
const SUPPLIER = "11111111-1111-4111-8111-111111111111";
const OTHER_SUPPLIER = "22222222-2222-4222-8222-222222222222";
const PRODUCT = "33333333-3333-4333-8333-333333333333";
const OTHER_PRODUCT = "44444444-4444-4444-8444-444444444444";
const BILL = "55555555-5555-4555-8555-555555555555";
const OTHER_BILL = "66666666-6666-4666-8666-666666666666";
const USER = "77777777-7777-4777-8777-777777777777";
const OTHER_USER = "88888888-8888-4888-8888-888888888888";
const RFQ = "99999999-9999-4999-8999-999999999999";
const OTHER_RFQ = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

const ownSupplier = { id: SUPPLIER, companyId: COMPANY } as never;
const otherSupplier = { id: OTHER_SUPPLIER, companyId: OTHER_COMPANY } as never;
const ownProduct = { id: PRODUCT, companyId: COMPANY } as never;
const otherProduct = { id: OTHER_PRODUCT, companyId: OTHER_COMPANY } as never;
const ownUser = { id: USER, companyId: COMPANY } as never;
const otherUser = { id: OTHER_USER, companyId: OTHER_COMPANY } as never;

function makeSupplierRepo(...rows: Array<{ id: string; companyId: string }>): never {
  return {
    findById: async (id: string) => {
      const row = rows.find((r) => r.id === id);
      return row ? (row as never) : (null as never);
    },
  } as never;
}

function makeProductRepo(...rows: Array<{ id: string; companyId: string }>): never {
  return {
    findById: async (id: string) => {
      const row = rows.find((r) => r.id === id);
      return row ? (row as never) : (null as never);
    },
  } as never;
}

function makeUserRepo(...rows: Array<{ id: string; companyId: string }>): never {
  return {
    findById: async (id: string) => {
      const row = rows.find((r) => r.id === id);
      return row ? (row as never) : (null as never);
    },
  } as never;
}

function makeBillRepo(...rows: Array<{ id: string; companyId: string; supplierId?: string; status?: string }>): never {
  return {
    findByIdInCompany: async (id: string, companyId: string) => {
      const row = rows.find((r) => r.id === id && r.companyId === companyId);
      return row ? (row as never) : (null as never);
    },
    applyPayment: async () => ({} as never),
  } as never;
}

describe("Update DTO whitelists (mass-assignment)", () => {
  test("vendor credit update rejects companyId/status/totals", () => {
    expect(() =>
      UpdateVendorCreditDto.parse({ companyId: OTHER_COMPANY, status: "posted", total: "9999.0000", reason: "ok" }),
    ).toThrow();
  });

  test("approval workflow update rejects companyId/createdBy/steps", () => {
    expect(() =>
      UpdateApprovalWorkflowDto.parse({ companyId: OTHER_COMPANY, createdBy: USER, steps: [], name: "renamed" }),
    ).toThrow();
  });

  test("submit for approval rejects unknown keys", () => {
    expect(() => SubmitForApprovalDto.parse({ documentType: "bill", documentId: BILL, companyId: OTHER_COMPANY })).toThrow();
  });

  test("supplier update rejects code/companyId", () => {
    expect(() => UpdateSupplierDto.parse({ code: "SUP-1", companyId: OTHER_COMPANY, name: "renamed" })).toThrow();
  });

  test("strict schemas reject unknown keys", () => {
    expect(() => UpdateVendorCreditDto.parse({ id: "x" })).toThrow();
    expect(() => UpdateApprovalWorkflowDto.parse({ id: "x" })).toThrow();
    expect(() => UpdateSupplierDto.parse({ id: "x" })).toThrow();
  });
});

describe("money math in document totals", () => {
  test("bill create computes subtotal/tax/total with decimal math", async () => {
    let saved: { id: string; [k: string]: unknown } | null = null;
    let lines: unknown[] = [];
    const repo = {
      getNextNumber: async () => "BILL-000001",
      create: async (data: unknown) => {
        saved = { ...(data as object), id: BILL };
        return saved;
      },
      createLines: async (data: unknown[]) => {
        lines = data;
      },
      findById: async () => saved,
      findLinesByBillId: async () => lines,
      updateStatusIf: async () => null,
    };
    const svc = new BillService(repo as never, makeSupplierRepo(ownSupplier as never));
    const body = CreateBillDto.parse({
      supplierId: SUPPLIER,
      date: "2026-01-01",
      dueDate: "2026-01-31",
      lines: [{ description: "Item", quantity: "3", unitPrice: "10.0000", discount: "5.0000", taxRate: "10" }],
    });
    const result = await svc.create({ ...body, companyId: COMPANY, userId: USER });
    expect(result.subtotal).toBe("25.0000");
    expect(result.taxAmount).toBe("2.5000");
    expect(result.total).toBe("27.5000");
    expect(result.lines[0].subtotal).toBe("25.0000");
  });

  test("bill create rejects non-numeric money fields", () => {
    expect(() =>
      CreateBillDto.parse({
        supplierId: SUPPLIER,
        date: "2026-01-01",
        dueDate: "2026-01-31",
        lines: [{ description: "Item", unitPrice: "abc", taxRate: "10" }],
      }),
    ).toThrow();
  });

  test("purchase order create computes totals with decimal math", async () => {
    let saved: { id: string; [k: string]: unknown } | null = null;
    const repo = {
      getNextNumber: async () => "PO-000001",
      create: async (data: unknown) => {
        saved = { ...(data as object), id: "po-1" };
        return saved;
      },
      createLines: async () => [],
      findById: async () => saved,
      findLinesByOrderId: async () => [],
      updateStatusIf: async () => null,
    };
    const svc = new PurchaseOrderService(repo as never, makeSupplierRepo(ownSupplier as never), makeProductRepo(ownProduct as never));
    const body = CreatePurchaseOrderDto.parse({
      supplierId: SUPPLIER,
      date: "2026-01-01",
      lines: [{ productId: PRODUCT, quantity: 2, unitPrice: "50.0000", taxRate: "10" }],
    });
    const result = await svc.create({ ...body, companyId: COMPANY, createdBy: USER });
    expect(result.subtotal).toBe("100.0000");
    expect(result.taxAmount).toBe("10.0000");
    expect(result.total).toBe("110.0000");
  });

  test("vendor credit create computes totals with decimal math", async () => {
    let saved: { id: string; [k: string]: unknown } | null = null;
    const repo = {
      getNextNumber: async () => "VC-000001",
      create: async (data: unknown) => {
        saved = { ...(data as object), id: "vc-1" };
        return saved;
      },
      createLine: async () => ({}),
      findById: async () => saved,
      findLinesByVendorCreditId: async () => [],
    };
    const svc = new VendorCreditService(repo as never, makeSupplierRepo(ownSupplier as never), makeBillRepo() as never);
    const body = {
      supplierId: SUPPLIER,
      date: "2026-01-02",
      lines: [{ description: "Credit", quantity: "2", unitPrice: "25.0000", taxRate: "10" }],
    };
    const result = await svc.create({ ...body, companyId: COMPANY, userId: USER } as never);
    expect(result.subtotal).toBe("50.0000");
    expect(result.taxAmount).toBe("5.0000");
    expect(result.total).toBe("55.0000");
  });

  test("supplier payment rejects a zero amount", async () => {
    const repo = { getNextNumber: async () => "SHP-000001", create: async () => ({}), findById: async () => null };
    const svc = new SupplierPaymentService(repo as never, makeSupplierRepo(ownSupplier as never), makeBillRepo() as never);
    const body = CreateSupplierPaymentDto.parse({ supplierId: SUPPLIER, date: "2026-01-05", amount: "0.0000" });
    await expect(svc.create({ ...body, companyId: COMPANY, createdBy: USER })).rejects.toThrow(BadRequestError);
  });

  test("purchase request computes estimatedTotal with decimal math", async () => {
    let saved: { id: string; [k: string]: unknown } | null = null;
    const repo = {
      getNextNumber: async () => "PR-000001",
      create: async (data: unknown) => {
        saved = { ...(data as object), id: "pr-1" };
        return saved;
      },
      createLines: async (data: unknown[]) => {
        saved = { ...(saved as object), _lines: data } as unknown as { id: string; [k: string]: unknown };
      },
      findById: async () => saved,
      findLinesByRequestId: async () => ((saved as { _lines?: unknown[] })?._lines ?? []),
    };
    const svc = new PurchaseRequestService(repo as never, makeUserRepo(ownUser as never));
    const body = {
      requestedBy: USER,
      date: "2026-01-01",
      lines: [{ description: "Item", quantity: "3", estimatedUnitPrice: "10.0000" }],
    };
    const result = await svc.create({ ...body, companyId: COMPANY, createdBy: USER } as never);
    expect(result.lines[0].estimatedTotal).toBe("30.0000");
  });

  test("supplier evaluation averages scores with decimal math", async () => {
    let saved: { id: string; [k: string]: unknown } | null = null;
    const repo = {
      create: async (data: unknown) => {
        saved = { ...(data as object), id: "eval-1" };
        return saved;
      },
      createCriteria: async () => [],
      findById: async () => saved,
      findCriteriaByEvaluationId: async () => [],
    };
    const svc = new SupplierEvaluationService(repo as never, makeSupplierRepo(ownSupplier as never), makeUserRepo() as never);
    const body = {
      supplierId: SUPPLIER,
      criteria: [
        { criterionName: "Quality", score: "4.0000", maxScore: "5" },
        { criterionName: "Delivery", score: "5.0000", maxScore: "5" },
        { criterionName: "Price", score: "3.0000", maxScore: "5" },
      ],
    };
    const result = await svc.create({ ...body, companyId: COMPANY } as never);
    expect(result.overallRating).toBe("4.0000");
  });
});

describe("tenant scoping of related entities", () => {
  test("bill create rejects a supplier from another tenant", async () => {
    const repo = { getNextNumber: async () => "BILL-000001", create: async () => ({}), createLines: async () => [] };
    const svc = new BillService(repo as never, makeSupplierRepo(otherSupplier as never));
    const body = CreateBillDto.parse({
      supplierId: OTHER_SUPPLIER,
      date: "2026-01-01",
      dueDate: "2026-01-31",
      lines: [{ description: "Item", quantity: "1", unitPrice: "10.0000", taxRate: "10" }],
    });
    await expect(svc.create({ ...body, companyId: COMPANY, userId: USER })).rejects.toThrow(NotFoundError);
  });

  test("purchase order create rejects a product from another tenant", async () => {
    const repo = { getNextNumber: async () => "PO-000001", create: async () => ({}), createLines: async () => [] };
    const svc = new PurchaseOrderService(repo as never, makeSupplierRepo(ownSupplier as never), makeProductRepo(otherProduct as never));
    const body = CreatePurchaseOrderDto.parse({
      supplierId: SUPPLIER,
      date: "2026-01-01",
      lines: [{ productId: OTHER_PRODUCT, quantity: 1, unitPrice: "10.0000", taxRate: "10" }],
    });
    await expect(svc.create({ ...body, companyId: COMPANY, createdBy: USER })).rejects.toThrow(NotFoundError);
  });

  test("vendor credit create rejects a supplier from another tenant", async () => {
    const repo = { getNextNumber: async () => "VC-000001", create: async () => ({}), createLine: async () => {} };
    const svc = new VendorCreditService(repo as never, makeSupplierRepo(otherSupplier as never), makeBillRepo() as never);
    const body = {
      supplierId: OTHER_SUPPLIER,
      date: "2026-01-02",
      lines: [{ description: "Credit", quantity: "1", unitPrice: "10.0000", taxRate: "10" }],
    };
    await expect(svc.create({ ...body, companyId: COMPANY, userId: USER } as never)).rejects.toThrow(NotFoundError);
  });

  test("vendor credit create rejects a bill that does not belong to the supplier", async () => {
    const repo = { getNextNumber: async () => "VC-000001", create: async () => ({}), createLine: async () => {} };
    const billRepo = { findByIdInCompany: async () => ({ id: BILL, companyId: COMPANY, supplierId: OTHER_SUPPLIER } as never), applyPayment: async () => ({}) };
    const svc = new VendorCreditService(repo as never, makeSupplierRepo(ownSupplier as never), billRepo as never);
    const body = {
      supplierId: SUPPLIER,
      billId: BILL,
      date: "2026-01-02",
      lines: [{ description: "Credit", quantity: "1", unitPrice: "10.0000", taxRate: "10" }],
    };
    await expect(svc.create({ ...body, companyId: COMPANY, userId: USER } as never)).rejects.toThrow(NotFoundError);
  });

  test("vendor credit create rejects a non-posted bill", async () => {
    const repo = { getNextNumber: async () => "VC-000001", create: async () => ({}), createLine: async () => {} };
    const billRepo = { findByIdInCompany: async () => ({ id: BILL, companyId: COMPANY, supplierId: SUPPLIER, status: "draft" } as never), applyPayment: async () => ({}) };
    const svc = new VendorCreditService(repo as never, makeSupplierRepo(ownSupplier as never), billRepo as never);
    const body = {
      supplierId: SUPPLIER,
      billId: BILL,
      date: "2026-01-02",
      lines: [{ description: "Credit", quantity: "1", unitPrice: "10.0000", taxRate: "10" }],
    };
    await expect(svc.create({ ...body, companyId: COMPANY, userId: USER } as never)).rejects.toThrow("Only posted bills can have vendor credits applied");
  });

  test("supplier payment rejects an invoice/bill from another tenant", async () => {
    const repo = { getNextNumber: async () => "SHP-000001", create: async () => ({}), findById: async () => null };
    const svc = new SupplierPaymentService(repo as never, makeSupplierRepo(ownSupplier as never), makeBillRepo() as never);
    const body = CreateSupplierPaymentDto.parse({ supplierId: SUPPLIER, billId: OTHER_BILL, date: "2026-01-05", amount: "25.0000" });
    await expect(svc.create({ ...body, companyId: COMPANY, createdBy: USER })).rejects.toThrow(NotFoundError);
  });

  test("supplier payment rejects paying a non-posted bill", async () => {
    const repo = { getNextNumber: async () => "SHP-000001", create: async () => ({}), findById: async () => null };
    const billRepo = { findByIdInCompany: async () => ({ id: BILL, companyId: COMPANY, supplierId: SUPPLIER, status: "draft" } as never), applyPayment: async () => ({}) };
    const svc = new SupplierPaymentService(repo as never, makeSupplierRepo(ownSupplier as never), billRepo as never);
    const body = CreateSupplierPaymentDto.parse({ supplierId: SUPPLIER, billId: BILL, date: "2026-01-05", amount: "25.0000" });
    await expect(svc.create({ ...body, companyId: COMPANY, createdBy: USER })).rejects.toThrow(BadRequestError);
  });

  test("goods received note create rejects a purchase order from another tenant", async () => {
    const repo = { getNextNumber: async () => "GRN-000001", create: async () => ({}), createLines: async () => [] };
    const poRepo = { findById: async () => ({ id: "po-1", companyId: OTHER_COMPANY, supplierId: SUPPLIER } as never) };
    const svc = new GoodsReceivedNoteService(repo as never, makeSupplierRepo(ownSupplier as never), poRepo as never, makeUserRepo() as never);
    const body = {
      purchaseOrderId: "po-1",
      supplierId: SUPPLIER,
      receivedDate: "2026-01-10",
      lines: [{ description: "Item", quantityReceived: "10", quantityAccepted: "10" }],
    };
    await expect(svc.create({ ...body, companyId: COMPANY, createdBy: USER } as never)).rejects.toThrow(NotFoundError);
  });

  test("purchase request create rejects a user from another tenant", async () => {
    const repo = { getNextNumber: async () => "PR-000001", create: async () => ({}), createLines: async () => [] };
    const svc = new PurchaseRequestService(repo as never, makeUserRepo(otherUser as never));
    const body = {
      requestedBy: OTHER_USER,
      date: "2026-01-01",
      lines: [{ description: "Item", quantity: "1", estimatedUnitPrice: "10.0000" }],
    };
    await expect(svc.create({ ...body, companyId: COMPANY, createdBy: USER } as never)).rejects.toThrow(NotFoundError);
  });

  test("rfq create rejects a supplier from another tenant", async () => {
    const repo = { getNextNumber: async () => "RFQ-000001", create: async () => ({}), createLines: async () => [] };
    const svc = new RfqService(repo as never, makeSupplierRepo(otherSupplier as never));
    const body = CreateRfqDto.parse({
      title: "RFQ 1",
      issueDate: "2026-01-01",
      supplierIds: [OTHER_SUPPLIER],
      lines: [{ description: "Item", quantity: "1" }],
    });
    await expect(svc.create({ ...body, companyId: COMPANY, createdBy: USER })).rejects.toThrow(NotFoundError);
  });

  test("rfq response rejects an rfq from another tenant", async () => {
    const repo = {
      findById: async () => ({ id: OTHER_RFQ, companyId: OTHER_COMPANY, status: "sent" } as never),
      findResponseByRfqAndSupplier: async () => null as never,
      createResponse: async () => ({}),
    };
    const svc = new RfqService(repo as never, makeSupplierRepo(ownSupplier as never));
    const body = CreateRfqResponseDto.parse({ rfqId: OTHER_RFQ, supplierId: SUPPLIER, totalAmount: "100.0000" });
    await expect(svc.submitResponse({ ...body, companyId: COMPANY })).rejects.toThrow(NotFoundError);
  });

  test("rfq response rejects a supplier from another tenant", async () => {
    const repo = {
      findById: async () => ({ id: RFQ, companyId: COMPANY, status: "sent" } as never),
      findResponseByRfqAndSupplier: async () => null as never,
      createResponse: async () => ({}),
    };
    const svc = new RfqService(repo as never, makeSupplierRepo(otherSupplier as never));
    const body = CreateRfqResponseDto.parse({ rfqId: RFQ, supplierId: OTHER_SUPPLIER, totalAmount: "100.0000" });
    await expect(svc.submitResponse({ ...body, companyId: COMPANY })).rejects.toThrow(NotFoundError);
  });

  test("supplier evaluation create rejects a supplier from another tenant", async () => {
    const repo = { create: async () => ({}), createCriteria: async () => [] };
    const svc = new SupplierEvaluationService(repo as never, makeSupplierRepo(otherSupplier as never), makeUserRepo() as never);
    const body = {
      supplierId: OTHER_SUPPLIER,
      criteria: [{ criterionName: "Quality", score: "4.0000", maxScore: "5" }],
    };
    await expect(svc.create({ ...body, companyId: COMPANY } as never)).rejects.toThrow(NotFoundError);
  });
});

describe("supplier payment write-back", () => {
  test("payment against own posted bill applies payment to the bill", async () => {
    const applied: string[] = [];
    const billRepo = {
      findByIdInCompany: async (id: string, companyId: string) =>
        id === BILL && companyId === COMPANY ? ({ id: BILL, companyId: COMPANY, supplierId: SUPPLIER, status: "posted", total: "100.0000", amountPaid: "0.0000" } as never) : (null as never),
      applyPayment: async (billId: string, companyId: string, amount: string) => {
        applied.push(`${billId}:${companyId}:${amount}`);
        return {} as never;
      },
    };
    const repo = {
      getNextNumber: async () => "SHP-000001",
      create: async (data: unknown) => ({ ...(data as object), id: "shp-1" }),
      findById: async () => null,
    };
    const svc = new SupplierPaymentService(repo as never, makeSupplierRepo(ownSupplier as never), billRepo as never);
    const body = CreateSupplierPaymentDto.parse({ supplierId: SUPPLIER, billId: BILL, date: "2026-01-05", amount: "25.0000" });
    const result = await svc.create({ ...body, companyId: COMPANY, createdBy: USER });
    expect(result.billId).toBe(BILL);
    expect(applied).toEqual([`${BILL}:${COMPANY}:25.0000`]);
  });

  test("payment rejects an amount exceeding the bill's remaining balance", async () => {
    const billRepo = {
      findByIdInCompany: async (id: string, companyId: string) =>
        id === BILL && companyId === COMPANY ? ({ id: BILL, companyId: COMPANY, supplierId: SUPPLIER, status: "posted", total: "100.0000", amountPaid: "80.0000" } as never) : (null as never),
      applyPayment: async () => ({} as never),
    };
    const repo = { getNextNumber: async () => "SHP-000001", create: async () => ({}), findById: async () => null };
    const svc = new SupplierPaymentService(repo as never, makeSupplierRepo(ownSupplier as never), billRepo as never);
    const body = CreateSupplierPaymentDto.parse({ supplierId: SUPPLIER, billId: BILL, date: "2026-01-05", amount: "30.0000" });
    await expect(svc.create({ ...body, companyId: COMPANY, createdBy: USER })).rejects.toThrow("exceeds the bill's outstanding balance");
  });
});

describe("supplier payment GL posting", () => {
  test("payment create posts a balanced AP/cash entry and stores journalEntryId", async () => {
    const applied: Array<{ billId: string; companyId: string; amount: string; tx: unknown }> = [];
    const updates: Array<{ id: string; data: Record<string, unknown> }> = [];
    const posted: Array<{ data: any; tx: unknown }> = [];
    const billRepo = {
      findByIdInCompany: async (id: string, companyId: string) =>
        id === BILL && companyId === COMPANY ? ({ id: BILL, companyId: COMPANY, supplierId: SUPPLIER, status: "posted", total: "100.0000", amountPaid: "0.0000" } as never) : (null as never),
      applyPayment: async (billId: string, companyId: string, amount: string, tx: unknown) => {
        applied.push({ billId, companyId, amount, tx });
        return {} as never;
      },
    };
    const repo = {
      getNextNumber: async () => "SHP-000001",
      create: async (data: any, tx: unknown) => ({ ...data, id: "shp-1" }),
      update: async (id: string, data: Record<string, unknown>) => { updates.push({ id, data }); return { id }; },
      findById: async () => null,
      withTransaction: async (fn: (tx: unknown) => Promise<unknown>) => fn("tx"),
    };
    const accountRepo = {
      findByCodeAndCompany: async (code: string) => ({ id: `acct-${code}`, code, companyId: COMPANY }),
    };
    const postingEngine = {
      createAndPost: async (data: any, tx: unknown) => { posted.push({ data, tx }); return { id: "je-1", ...data }; },
    };
    const svc = new SupplierPaymentService(repo as never, makeSupplierRepo(ownSupplier as never), billRepo as never, accountRepo as never, postingEngine as never);
    const body = CreateSupplierPaymentDto.parse({ supplierId: SUPPLIER, billId: BILL, date: "2026-01-05", amount: "25.0000" });

    const result = await svc.create({ ...body, companyId: COMPANY, createdBy: USER });

    expect(applied).toEqual([{ billId: BILL, companyId: COMPANY, amount: "25.0000", tx: "tx" }]);
    expect(posted).toHaveLength(1);
    expect(posted[0].tx).toBe("tx");
    expect(posted[0].data.companyId).toBe(COMPANY);
    expect(posted[0].data.userId).toBe(USER);
    expect(posted[0].data.type).toBe("supplier_payment");
    expect(posted[0].data.reference).toBe("SHP-000001");
    const lines = posted[0].data.lines;
    const debit = lines.filter((l: any) => l.debit !== "0").reduce((s: number, l: any) => s + Number(l.debit), 0);
    const credit = lines.filter((l: any) => l.credit !== "0").reduce((s: number, l: any) => s + Number(l.credit), 0);
    expect(debit).toBe(credit);
    expect(lines).toEqual(expect.arrayContaining([
      expect.objectContaining({ accountId: "acct-2000", debit: "25.0000", credit: "0" }),
      expect.objectContaining({ accountId: "acct-1000", debit: "0", credit: "25.0000" }),
    ]));
    expect(updates).toEqual([{ id: "shp-1", data: { journalEntryId: "je-1" } }]);
    expect(result.id).toBe("shp-1");
  });

  test("payment create rejects when the AP account is missing from the chart", async () => {
    const billRepo = {
      findByIdInCompany: async () => ({ id: BILL, companyId: COMPANY, supplierId: SUPPLIER, status: "posted", total: "100.0000", amountPaid: "0.0000" } as never),
      applyPayment: async () => ({} as never),
    };
    const repo = {
      getNextNumber: async () => "SHP-000001",
      create: async () => ({}),
      update: async () => ({}),
      findById: async () => null,
      withTransaction: async (fn: (tx: unknown) => Promise<unknown>) => fn("tx"),
    };
    const accountRepo = {
      findByCodeAndCompany: async (code: string) => code === "2000" ? null : ({ id: `acct-${code}`, code, companyId: COMPANY }),
    };
    const postingEngine = {
      createAndPost: async () => { throw new Error("should not post"); },
    };
    const svc = new SupplierPaymentService(repo as never, makeSupplierRepo(ownSupplier as never), billRepo as never, accountRepo as never, postingEngine as never);
    const body = CreateSupplierPaymentDto.parse({ supplierId: SUPPLIER, billId: BILL, date: "2026-01-05", amount: "25.0000" });

    await expect(svc.create({ ...body, companyId: COMPANY, createdBy: USER })).rejects.toThrow(NotFoundError);
  });
});

describe("vendor credit GL posting", () => {
  test("vendor credit post creates a balanced AP/purchases/GST entry and stores journalEntryId", async () => {
    const noteRow = {
      id: "vc-1",
      companyId: COMPANY,
      status: "draft",
      number: "VC-000001",
      date: "2026-01-02",
      subtotal: "50.0000",
      taxAmount: "5.0000",
      total: "55.0000",
    };
    const updates: Array<{ id: string; data: Record<string, unknown> }> = [];
    const posted: Array<{ data: any; tx: unknown }> = [];
    let row = { ...noteRow };
    const repo = {
      findById: async () => row,
      findLinesByVendorCreditId: async () => [],
      updateStatusIf: async () => { row = { ...row, status: "posted" }; return row; },
      update: async (id: string, data: Record<string, unknown>) => { updates.push({ id, data }); row = { ...row, ...data }; return row; },
      withTransaction: async (fn: (tx: unknown) => Promise<unknown>) => fn("tx"),
    };
    const accountRepo = {
      findByCodeAndCompany: async (code: string) => ({ id: `acct-${code}`, code, companyId: COMPANY }),
    };
    const postingEngine = {
      createAndPost: async (data: any, tx: unknown) => { posted.push({ data, tx }); return { id: "je-1", ...data }; },
    };
    const svc = new VendorCreditService(repo as never, makeSupplierRepo(ownSupplier as never), makeBillRepo() as never, accountRepo as never, postingEngine as never);

    const result = await svc.post("vc-1", COMPANY, USER);

    expect(posted).toHaveLength(1);
    expect(posted[0].tx).toBe("tx");
    expect(posted[0].data.companyId).toBe(COMPANY);
    expect(posted[0].data.userId).toBe(USER);
    expect(posted[0].data.type).toBe("vendor_credit");
    expect(posted[0].data.reference).toBe("VC-000001");
    const lines = posted[0].data.lines;
    const debit = lines.filter((l: any) => l.debit !== "0").reduce((s: number, l: any) => s + Number(l.debit), 0);
    const credit = lines.filter((l: any) => l.credit !== "0").reduce((s: number, l: any) => s + Number(l.credit), 0);
    expect(debit).toBe(credit);
    expect(lines).toEqual(expect.arrayContaining([
      expect.objectContaining({ accountId: "acct-2000", debit: "55.0000", credit: "0" }),
      expect.objectContaining({ accountId: "acct-5100", debit: "0", credit: "50.0000" }),
      expect.objectContaining({ accountId: "acct-1200", debit: "0", credit: "5.0000" }),
    ]));
    expect(updates).toEqual([{ id: "vc-1", data: { journalEntryId: "je-1" } }]);
    expect(result.status).toBe("posted");
  });

  test("vendor credit post omits the GST line when taxAmount is zero", async () => {
    const noteRow = {
      id: "vc-1",
      companyId: COMPANY,
      status: "draft",
      number: "VC-000001",
      date: "2026-01-02",
      subtotal: "50.0000",
      taxAmount: "0.0000",
      total: "50.0000",
    };
    const posted: Array<{ data: any }> = [];
    const repo = {
      findById: async () => noteRow,
      findLinesByVendorCreditId: async () => [],
      updateStatusIf: async () => ({ ...noteRow, status: "posted" }),
      update: async () => ({ ...noteRow, status: "posted" }),
      withTransaction: async (fn: (tx: unknown) => Promise<unknown>) => fn("tx"),
    };
    const accountRepo = {
      findByCodeAndCompany: async (code: string) => ({ id: `acct-${code}`, code, companyId: COMPANY }),
    };
    const postingEngine = {
      createAndPost: async (data: any, tx: unknown) => { posted.push({ data }); return { id: "je-2", ...data }; },
    };
    const svc = new VendorCreditService(repo as never, makeSupplierRepo(ownSupplier as never), makeBillRepo() as never, accountRepo as never, postingEngine as never);

    await svc.post("vc-1", COMPANY, USER);

    expect(posted[0].data.lines).toHaveLength(2);
  });

  test("vendor credit post rejects when a required account is missing from the chart", async () => {
    const noteRow = {
      id: "vc-1",
      companyId: COMPANY,
      status: "draft",
      number: "VC-000001",
      date: "2026-01-02",
      subtotal: "50.0000",
      taxAmount: "5.0000",
      total: "55.0000",
    };
    const repo = {
      findById: async () => noteRow,
      findLinesByVendorCreditId: async () => [],
      updateStatusIf: async () => ({ ...noteRow, status: "posted" }),
      update: async () => ({ ...noteRow, status: "posted" }),
      withTransaction: async (fn: (tx: unknown) => Promise<unknown>) => fn("tx"),
    };
    const accountRepo = {
      findByCodeAndCompany: async (code: string) => code === "5100" ? null : ({ id: `acct-${code}`, code, companyId: COMPANY }),
    };
    const postingEngine = {
      createAndPost: async () => { throw new Error("should not post"); },
    };
    const svc = new VendorCreditService(repo as never, makeSupplierRepo(ownSupplier as never), makeBillRepo() as never, accountRepo as never, postingEngine as never);

    await expect(svc.post("vc-1", COMPANY, USER)).rejects.toThrow(NotFoundError);
  });

  test("posted vendor credit cannot be updated or deleted", async () => {
    const repo = {
      findById: async () => ({ id: "vc-1", companyId: COMPANY, status: "posted" }),
      findLinesByVendorCreditId: async () => [],
    };
    const svc = new VendorCreditService(repo as never, makeSupplierRepo(ownSupplier as never), makeBillRepo() as never);
    await expect(svc.update("vc-1", UpdateVendorCreditDto.parse({ reason: "nope" }), COMPANY)).rejects.toThrow(BadRequestError);
    await expect(svc.delete("vc-1", COMPANY)).rejects.toThrow(BadRequestError);
  });
});

describe("atomic status transitions", () => {
  test("bill post only succeeds once from draft", async () => {
    const repo = {
      findById: async () => ({ id: BILL, companyId: COMPANY, status: "posted" }),
      updateStatusIf: async () => null as never,
      findLinesByBillId: async () => [],
    };
    const svc = new BillService(repo as never, makeSupplierRepo(ownSupplier as never));
    await expect(svc.post(BILL, COMPANY, USER)).rejects.toThrow(BadRequestError);
  });

  test("bill post creates a balanced GL entry and stores journalEntryId", async () => {
    const billRow = {
      id: BILL,
      companyId: COMPANY,
      status: "draft",
      number: "BILL-0001",
      date: "2026-01-05",
      subtotal: "100.0000",
      taxAmount: "10.0000",
      total: "110.0000",
    };
    const updates: Array<{ id: string; data: Record<string, unknown> }> = [];
    const posted: Array<{ data: any; tx: unknown }> = [];
    let row = { ...billRow };
    const repo = {
      findById: async () => row,
      updateStatusIf: async () => { row = { ...row, status: "posted" }; return row; },
      update: async (id: string, data: Record<string, unknown>) => { updates.push({ id, data }); row = { ...row, ...data }; return row; },
      findLinesByBillId: async () => [],
      withTransaction: async (fn: (tx: unknown) => Promise<unknown>) => fn("tx"),
    };
    const accountRepo = {
      findByCodeAndCompany: async (code: string) => ({ id: `acct-${code}`, code, companyId: COMPANY }),
    };
    const postingEngine = {
      createAndPost: async (data: any, tx: unknown) => { posted.push({ data, tx }); return { id: "je-3", ...data }; },
    };
    const svc = new BillService(repo as never, makeSupplierRepo(ownSupplier as never), accountRepo as never, postingEngine as never);

    const result = await svc.post(BILL, COMPANY, USER);

    expect(posted).toHaveLength(1);
    expect(posted[0].tx).toBe("tx");
    expect(posted[0].data.companyId).toBe(COMPANY);
    expect(posted[0].data.userId).toBe(USER);
    expect(posted[0].data.type).toBe("purchases");
    expect(posted[0].data.reference).toBe("BILL-0001");
    const lines = posted[0].data.lines;
    const debit = lines.filter((l: any) => l.debit !== "0").reduce((s: number, l: any) => s + Number(l.debit), 0);
    const credit = lines.filter((l: any) => l.credit !== "0").reduce((s: number, l: any) => s + Number(l.credit), 0);
    expect(debit).toBe(credit);
    expect(lines).toEqual(expect.arrayContaining([
      expect.objectContaining({ accountId: "acct-5100", debit: "100.0000", credit: "0" }),
      expect.objectContaining({ accountId: "acct-1200", debit: "10.0000", credit: "0" }),
      expect.objectContaining({ accountId: "acct-2000", debit: "0", credit: "110.0000" }),
    ]));
    expect(updates).toEqual([{ id: BILL, data: { journalEntryId: "je-3" } }]);
    expect(result.status).toBe("posted");
  });

  test("bill post rejects when a required account is missing from the chart", async () => {
    const billRow = {
      id: BILL,
      companyId: COMPANY,
      status: "draft",
      number: "BILL-0001",
      date: "2026-01-05",
      subtotal: "100.0000",
      taxAmount: "10.0000",
      total: "110.0000",
    };
    const repo = {
      findById: async () => billRow,
      updateStatusIf: async () => ({ ...billRow, status: "posted" }),
      update: async () => ({ ...billRow, status: "posted" }),
      findLinesByBillId: async () => [],
      withTransaction: async (fn: (tx: unknown) => Promise<unknown>) => fn("tx"),
    };
    const accountRepo = {
      findByCodeAndCompany: async (code: string) => code === "2000" ? null : ({ id: `acct-${code}`, code, companyId: COMPANY }),
    };
    const postingEngine = {
      createAndPost: async () => { throw new Error("should not post"); },
    };
    const svc = new BillService(repo as never, makeSupplierRepo(ownSupplier as never), accountRepo as never, postingEngine as never);

    await expect(svc.post(BILL, COMPANY, USER)).rejects.toThrow(NotFoundError);
  });


  test("purchase order draft -> confirmed is allowed", async () => {
    let status = "draft";
    const repo = {
      findById: async () => ({ id: "po-1", companyId: COMPANY, status }),
      updateStatusIf: async (_id: string, from: string, to: string) => {
        if (status !== from) return null as never;
        status = to;
        return { id: "po-1", status: to };
      },
      findLinesByOrderId: async () => [],
    };
    const svc = new PurchaseOrderService(repo as never, makeSupplierRepo(ownSupplier as never) as never, makeProductRepo() as never);
    const result = await svc.updateStatus("po-1", "confirmed", COMPANY);
    expect(result.status).toBe("confirmed");
  });

  test("purchase order confirmed -> confirmed is rejected", async () => {
    const repo = {
      findById: async () => ({ id: "po-1", companyId: COMPANY, status: "confirmed" }),
      updateStatusIf: async () => null as never,
      findLinesByOrderId: async () => [],
    };
    const svc = new PurchaseOrderService(repo as never, makeSupplierRepo(ownSupplier as never) as never, makeProductRepo() as never);
    await expect(svc.updateStatus("po-1", "confirmed", COMPANY)).rejects.toThrow(BadRequestError);
  });

  test("goods received note complete only succeeds from draft", async () => {
    const repo = {
      findById: async () => ({ id: "grn-1", companyId: COMPANY, status: "completed" }),
      updateStatusIf: async () => null as never,
      findLinesByGrnId: async () => [],
    };
    const svc = new GoodsReceivedNoteService(repo as never, makeSupplierRepo(ownSupplier as never) as never, {} as never, makeUserRepo() as never);
    await expect(svc.updateStatus("grn-1", "completed", COMPANY)).rejects.toThrow(BadRequestError);
  });

  test("rfq send only succeeds from draft", async () => {
    const repo = {
      findById: async () => ({ id: RFQ, companyId: COMPANY, status: "sent" }),
      updateStatusIf: async () => null as never,
      findLinesByRfqId: async () => [],
      findResponsesByRfqId: async () => [],
    };
    const svc = new RfqService(repo as never, makeSupplierRepo(ownSupplier as never) as never);
    await expect(svc.updateStatus(RFQ, "sent", COMPANY)).rejects.toThrow(BadRequestError);
  });

  test("purchase request approve only succeeds from draft", async () => {
    const repo = {
      findById: async () => ({ id: "pr-1", companyId: COMPANY, status: "approved" }),
      update: async () => null as never,
      findLinesByRequestId: async () => [],
    };
    const svc = new PurchaseRequestService(repo as never, makeUserRepo(ownUser as never) as never);
    await expect(svc.updateStatus("pr-1", "approved", COMPANY, USER)).rejects.toThrow(BadRequestError);
  });
});

describe("approval workflow", () => {
  test("approveReject rejects an already resolved request", async () => {
    const repo = {
      findRequestById: async () => ({ id: "ar-1", companyId: COMPANY, status: "approved", currentStep: 1, workflowId: "wf-1" }),
    };
    const svc = new ApprovalWorkflowService(repo as never);
    await expect(svc.approveReject({ action: "approved", requestId: "ar-1", userId: USER, companyId: COMPANY })).rejects.toThrow(BadRequestError);
  });

  test("rfq duplicate response raises a conflict", async () => {
    const repo = {
      findById: async () => ({ id: RFQ, companyId: COMPANY, status: "sent" }),
      findResponseByRfqAndSupplier: async () => ({ id: "resp-1", rfqId: RFQ, supplierId: SUPPLIER } as never),
      createResponse: async () => ({}),
    };
    const svc = new RfqService(repo as never, makeSupplierRepo(ownSupplier as never) as never);
    const body = CreateRfqResponseDto.parse({ rfqId: RFQ, supplierId: SUPPLIER, totalAmount: "100.0000" });
    await expect(svc.submitResponse({ ...body, companyId: COMPANY })).rejects.toThrow(ConflictError);
  });
});
