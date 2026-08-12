import { describe, expect, test } from "bun:test";
import { BadRequestError, NotFoundError } from "@onetok/shared";

import { InvoiceService } from "../modules/sales/services/invoice.service.js";
import { QuoteService } from "../modules/sales/services/quote.service.js";
import { SalesOrderService } from "../modules/sales/services/sales-order.service.js";
import { CreditNoteService } from "../modules/sales/services/credit-note.service.js";
import { DebitNoteService } from "../modules/sales/services/debit-note.service.js";
import { ReceiptService } from "../modules/sales/services/receipt.service.js";
import { CollectionService } from "../modules/sales/services/collection.service.js";
import { CustomerPricingService } from "../modules/sales/services/customer-pricing.service.js";
import { DiscountService } from "../modules/sales/services/discount.service.js";
import { SalesPerformanceService } from "../modules/sales/services/sales-performance.service.js";
import { SalesTargetService } from "../modules/sales/services/sales-target.service.js";

import { UpdateCreditNoteDto } from "../modules/sales/dto/credit-note.dto.js";
import { UpdateDebitNoteDto } from "../modules/sales/dto/debit-note.dto.js";
import { UpdateDeliveryNoteDto } from "../modules/sales/dto/delivery-note.dto.js";
import { UpdateCollectionDto } from "../modules/sales/dto/collection.dto.js";
import { UpdateCustomerGroupDto } from "../modules/sales/dto/customer-group.dto.js";
import { CreateInvoiceDto, CreateReceiptDto } from "../modules/sales/dto/invoice.dto.js";
import { CreateSalesOrderDto } from "../modules/sales/dto/sales.dto.js";
import { CreateCustomerPriceDto } from "../modules/sales/dto/customer-pricing.dto.js";

const COMPANY = "c1";
const OTHER_COMPANY = "c2";
const CUSTOMER = "11111111-1111-4111-8111-111111111111";
const OTHER_CUSTOMER = "22222222-2222-4222-8222-222222222222";
const PRODUCT = "33333333-3333-4333-8333-333333333333";
const OTHER_PRODUCT = "44444444-4444-4444-8444-444444444444";
const GROUP = "group-1";
const OTHER_GROUP = "group-2";
const USER = "user-1";
const OTHER_USER = "user-2";
const INVOICE = "55555555-5555-4555-8555-555555555555";
const OTHER_INVOICE = "66666666-6666-4666-8666-666666666666";

const ownCustomer = { id: CUSTOMER, companyId: COMPANY } as never;
const otherCustomer = { id: OTHER_CUSTOMER, companyId: OTHER_COMPANY } as never;
const ownProduct = { id: PRODUCT, companyId: COMPANY } as never;
const otherProduct = { id: OTHER_PRODUCT, companyId: OTHER_COMPANY } as never;
const ownGroup = { id: GROUP, companyId: COMPANY } as never;
const otherGroup = { id: OTHER_GROUP, companyId: OTHER_COMPANY } as never;
const ownUser = { id: USER, companyId: COMPANY } as never;
const otherUser = { id: OTHER_USER, companyId: OTHER_COMPANY } as never;
const ownInvoice = { id: INVOICE, companyId: COMPANY, customerId: CUSTOMER, status: "posted", total: "100.0000", amountPaid: "0.0000" } as never;
const otherInvoice = { id: OTHER_INVOICE, companyId: OTHER_COMPANY, customerId: OTHER_CUSTOMER } as never;

function makeCustomerRepo(...rows: Array<{ id: string; companyId: string }>): never {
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

describe("Update DTO whitelists (C1/H1 mass-assignment)", () => {
  test("credit note update rejects companyId/number/status/total", () => {
    expect(() =>
      UpdateCreditNoteDto.parse({ companyId: OTHER_COMPANY, number: "CN-1", status: "posted", total: "9999.0000", reason: "ok" }),
    ).toThrow();
  });

  test("delivery note update rejects companyId/status/number", () => {
    expect(() =>
      UpdateDeliveryNoteDto.parse({ companyId: OTHER_COMPANY, status: "confirmed", number: "DN-1", notes: "ok" }),
    ).toThrow();
  });

  test("collection update rejects companyId/status/customerId/invoiceId", () => {
    expect(() =>
      UpdateCollectionDto.parse({ companyId: OTHER_COMPANY, status: "completed", customerId: OTHER_CUSTOMER, invoiceId: OTHER_INVOICE }),
    ).toThrow();
  });

  test("customer group update rejects companyId/createdAt", () => {
    expect(() =>
      UpdateCustomerGroupDto.parse({ companyId: OTHER_COMPANY, name: "renamed" }),
    ).toThrow();
  });

  test("strict schemas reject unknown keys", () => {
    expect(() => UpdateCreditNoteDto.parse({ id: "x" })).toThrow();
    expect(() => UpdateDeliveryNoteDto.parse({ id: "x" })).toThrow();
    expect(() => UpdateCollectionDto.parse({ id: "x" })).toThrow();
    expect(() => UpdateCustomerGroupDto.parse({ id: "x" })).toThrow();
  });
});

describe("money math in document totals (C2)", () => {
  test("invoice create computes subtotal/tax/total with decimal math", async () => {
    let saved: { id: string; [k: string]: unknown } | null = null;
    let lines: unknown[] = [];
    const repo = {
      getNextNumber: async () => "INV-000001",
      create: async (data: unknown) => {
        saved = { ...(data as object), id: INVOICE };
        return saved;
      },
      createLines: async (data: unknown[]) => {
        lines = data;
      },
      findById: async () => saved,
      findLinesByInvoiceId: async () => lines,
      updateStatusIf: async () => null,
    };
    const svc = new InvoiceService(repo as never, makeCustomerRepo(ownCustomer as never));
    const body = CreateInvoiceDto.parse({
      customerId: CUSTOMER,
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

  test("invoice create rejects non-numeric money fields", () => {
    expect(() =>
      CreateInvoiceDto.parse({
        customerId: CUSTOMER,
        date: "2026-01-01",
        dueDate: "2026-01-31",
        lines: [{ description: "Item", unitPrice: "abc", taxRate: "10" }],
      }),
    ).toThrow();
  });

  test("sales order create computes totals with decimal math", async () => {
    let saved: { id: string; [k: string]: unknown } | null = null;
    const repo = {
      getNextNumber: async () => "SO-000001",
      create: async (data: unknown) => {
        saved = { ...(data as object), id: "so-1" };
        return saved;
      },
      createLines: async () => [],
      findById: async () => saved,
      findLinesByOrderId: async () => [],
      updateStatusIf: async () => null,
    };
    const svc = new SalesOrderService(repo as never, makeCustomerRepo(ownCustomer as never), makeProductRepo(ownProduct as never));
    const body = CreateSalesOrderDto.parse({
      customerId: CUSTOMER,
      date: "2026-01-01",
      lines: [{ productId: PRODUCT, quantity: 2, unitPrice: "50.0000", taxRate: "10" }],
    });
    const result = await svc.create({ ...body, companyId: COMPANY, createdBy: USER });
    expect(result.subtotal).toBe("100.0000");
    expect(result.taxAmount).toBe("10.0000");
    expect(result.total).toBe("110.0000");
  });

  test("sales order create rejects products from another tenant", async () => {
    const repo = {
      getNextNumber: async () => "SO-000001",
      create: async () => ({}),
      createLines: async () => [],
    };
    const svc = new SalesOrderService(repo as never, makeCustomerRepo(ownCustomer as never), makeProductRepo(otherProduct as never));
    const body = CreateSalesOrderDto.parse({
      customerId: CUSTOMER,
      date: "2026-01-01",
      lines: [{ productId: OTHER_PRODUCT, quantity: 1, unitPrice: "10.0000", taxRate: "10" }],
    });
    await expect(svc.create({ ...body, companyId: COMPANY, createdBy: USER })).rejects.toThrow(NotFoundError);
  });
});

describe("tenant scoping of related entities", () => {
  test("invoice create rejects a customer from another tenant", async () => {
    const repo = { getNextNumber: async () => "INV-000001", create: async () => ({}), createLines: async () => [] };
    const svc = new InvoiceService(repo as never, makeCustomerRepo(otherCustomer as never));
    const body = CreateInvoiceDto.parse({
      customerId: OTHER_CUSTOMER,
      date: "2026-01-01",
      dueDate: "2026-01-31",
      lines: [{ description: "Item", quantity: "1", unitPrice: "10.0000", taxRate: "10" }],
    });
    await expect(svc.create({ ...body, companyId: COMPANY, userId: USER })).rejects.toThrow(NotFoundError);
  });

  test("quote create rejects a customer from another tenant", async () => {
    const repo = { getNextNumber: async () => "QUO-000001", create: async () => ({}), findById: async () => null };
    const svc = new QuoteService(repo as never, makeCustomerRepo(otherCustomer as never));
    const body = CreateInvoiceDto.parse({
      customerId: OTHER_CUSTOMER,
      date: "2026-01-01",
      dueDate: "2026-01-31",
      lines: [{ description: "Item", quantity: "1", unitPrice: "10.0000", taxRate: "10" }],
    });
    await expect(svc.create({ ...body, companyId: COMPANY, userId: USER })).rejects.toThrow(NotFoundError);
  });

  test("credit note create rejects a customer from another tenant", async () => {
    const repo = { getNextNumber: async () => "CN-000001", create: async () => ({}), createLine: async () => {} };
    const svc = new CreditNoteService(repo as never, makeCustomerRepo(otherCustomer as never));
    const body = {
      customerId: OTHER_CUSTOMER,
      date: "2026-01-01",
      lines: [{ description: "Item", quantity: "1", unitPrice: "10.0000", taxRate: "10" }],
    };
    await expect(svc.create({ ...body, companyId: COMPANY, userId: USER })).rejects.toThrow(NotFoundError);
  });

  test("credit note create rejects an invoice from another tenant", async () => {
    const repo = { getNextNumber: async () => "CN-000001", create: async () => ({}), createLine: async () => {} };
    const invoiceRepo = { findByIdInCompany: async () => null as never };
    const svc = new CreditNoteService(repo as never, makeCustomerRepo(ownCustomer as never), undefined, undefined, undefined, invoiceRepo as never);
    const body = {
      customerId: CUSTOMER,
      invoiceId: OTHER_INVOICE,
      date: "2026-01-01",
      lines: [{ description: "Item", quantity: "1", unitPrice: "10.0000", taxRate: "10" }],
    };
    await expect(svc.create({ ...body, companyId: COMPANY, userId: USER })).rejects.toThrow(NotFoundError);
  });

  test("credit note create rejects an invoice belonging to another customer", async () => {
    const repo = { getNextNumber: async () => "CN-000001", create: async () => ({}), createLine: async () => {} };
    const invoiceRepo = {
      findByIdInCompany: async () => ({ id: INVOICE, companyId: COMPANY, customerId: OTHER_CUSTOMER, status: "posted" } as never),
    };
    const svc = new CreditNoteService(repo as never, makeCustomerRepo(ownCustomer as never), undefined, undefined, undefined, invoiceRepo as never);
    const body = {
      customerId: CUSTOMER,
      invoiceId: INVOICE,
      date: "2026-01-01",
      lines: [{ description: "Item", quantity: "1", unitPrice: "10.0000", taxRate: "10" }],
    };
    await expect(svc.create({ ...body, companyId: COMPANY, userId: USER })).rejects.toThrow("does not belong");
  });

  test("credit note create rejects an invoice that is not posted", async () => {
    const repo = { getNextNumber: async () => "CN-000001", create: async () => ({}), createLine: async () => {} };
    const invoiceRepo = {
      findByIdInCompany: async () => ({ id: INVOICE, companyId: COMPANY, customerId: CUSTOMER, status: "draft" } as never),
    };
    const svc = new CreditNoteService(repo as never, makeCustomerRepo(ownCustomer as never), undefined, undefined, undefined, invoiceRepo as never);
    const body = {
      customerId: CUSTOMER,
      invoiceId: INVOICE,
      date: "2026-01-01",
      lines: [{ description: "Item", quantity: "1", unitPrice: "10.0000", taxRate: "10" }],
    };
    await expect(svc.create({ ...body, companyId: COMPANY, userId: USER })).rejects.toThrow("Only posted invoices can have credit notes applied");
  });

  test("credit note create accepts an invoice in overdue status", async () => {
    let created: Record<string, unknown> | null = null;
    const repo = {
      getNextNumber: async () => "CN-000001",
      create: async (data: unknown) => { created = { ...(data as object), id: "cn-1" }; return created; },
      createLine: async () => {},
      findById: async () => created,
      findLinesByCreditNoteId: async () => [],
    };
    const invoiceRepo = {
      findByIdInCompany: async () => ({ id: INVOICE, companyId: COMPANY, customerId: CUSTOMER, status: "overdue" } as never),
    };
    const svc = new CreditNoteService(repo as never, makeCustomerRepo(ownCustomer as never), undefined, undefined, undefined, invoiceRepo as never);
    const body = {
      customerId: CUSTOMER,
      invoiceId: INVOICE,
      date: "2026-01-01",
      lines: [{ description: "Item", quantity: "1", unitPrice: "10.0000", taxRate: "10" }],
    };
    const result = await svc.create({ ...body, companyId: COMPANY, userId: USER } as never);
    expect(result.invoiceId).toBe(INVOICE);
  });

  test("customer pricing create rejects cross-tenant product", async () => {
    const repo = { create: async () => ({}), findById: async () => null };
    const svc = new CustomerPricingService(repo as never, makeCustomerRepo(ownCustomer as never), makeProductRepo(otherProduct as never));
    const body = CreateCustomerPriceDto.parse({ customerId: CUSTOMER, productId: OTHER_PRODUCT, unitPrice: "5.0000" });
    await expect(svc.create({ ...body, companyId: COMPANY, createdBy: USER })).rejects.toThrow(NotFoundError);
  });

  test("discount create rejects cross-tenant customer group", async () => {
    const groupRepo = { findById: async () => otherGroup };
    const productRepo = { findById: async () => null };
    const repo = { create: async () => ({}), findById: async () => null };
    const svc = new DiscountService(repo as never, groupRepo as never, productRepo as never);
    const body = {
      name: "Promo",
      value: "10.0000",
      customerGroupId: OTHER_GROUP,
    };
    await expect(svc.create({ ...body, companyId: COMPANY, createdBy: USER } as never)).rejects.toThrow(NotFoundError);
  });

  test("sales performance create rejects cross-tenant user", async () => {
    const repo = { create: async () => ({}), findById: async () => null };
    const svc = new SalesPerformanceService(repo as never, makeUserRepo(otherUser as never));
    const body = { userId: OTHER_USER, periodStart: "2026-01-01", periodEnd: "2026-01-31" };
    await expect(svc.create({ ...body, companyId: COMPANY } as never)).rejects.toThrow(NotFoundError);
  });

  test("sales target create rejects cross-tenant assignee", async () => {
    const repo = { create: async () => ({}), findById: async () => null };
    const svc = new SalesTargetService(repo as never, makeUserRepo(otherUser as never));
    const body = { assignedTo: OTHER_USER, name: "Q1", periodStart: "2026-01-01", periodEnd: "2026-03-31" };
    await expect(svc.create({ ...body, companyId: COMPANY, createdBy: USER } as never)).rejects.toThrow(NotFoundError);
  });
});

describe("receipt payment write-back (C5/C6)", () => {
  test("receipt against own invoice applies payment to the invoice", async () => {
    const applied: string[] = [];
    const invoiceRepo = {
      findByIdInCompany: async (id: string, companyId: string) =>
        id === INVOICE && companyId === COMPANY ? (ownInvoice as never) : (null as never),
      applyPayment: async (invoiceId: string, companyId: string, amount: string) => {
        applied.push(`${invoiceId}:${companyId}:${amount}`);
        return {} as never;
      },
    };
    const repo = {
      getNextNumber: async () => "RCP-000001",
      create: async (data: unknown) => ({ ...(data as object), id: "rcp-1" }),
      findById: async () => null,
    };
    const svc = new ReceiptService(repo as never, makeCustomerRepo(ownCustomer as never), invoiceRepo as never);
    const body = CreateReceiptDto.parse({ customerId: CUSTOMER, invoiceId: INVOICE, date: "2026-01-05", amount: "25.0000" });
    const result = await svc.create({ ...body, companyId: COMPANY, createdBy: USER });
    expect(result.invoiceId).toBe(INVOICE);
    expect(applied).toEqual([`${INVOICE}:${COMPANY}:25.0000`]);
  });

  test("receipt rejects an invoice from another tenant", async () => {
    const invoiceRepo = {
      findByIdInCompany: async () => null as never,
      applyPayment: async () => ({} as never),
    };
    const repo = { getNextNumber: async () => "RCP-000001", create: async () => ({}), findById: async () => null };
    const svc = new ReceiptService(repo as never, makeCustomerRepo(ownCustomer as never), invoiceRepo as never);
    const body = CreateReceiptDto.parse({ customerId: CUSTOMER, invoiceId: OTHER_INVOICE, date: "2026-01-05", amount: "25.0000" });
    await expect(svc.create({ ...body, companyId: COMPANY, createdBy: USER })).rejects.toThrow(NotFoundError);
  });

  test("receipt rejects a zero amount", async () => {
    const invoiceRepo = { findByIdInCompany: async () => ownInvoice as never, applyPayment: async () => ({}) };
    const repo = { getNextNumber: async () => "RCP-000001", create: async () => ({}), findById: async () => null };
    const svc = new ReceiptService(repo as never, makeCustomerRepo(ownCustomer as never), invoiceRepo as never);
    const body = CreateReceiptDto.parse({ customerId: CUSTOMER, invoiceId: INVOICE, date: "2026-01-05", amount: "0.0000" });
    await expect(svc.create({ ...body, companyId: COMPANY, createdBy: USER })).rejects.toThrow(BadRequestError);
  });

  test("receipt rejects an invoice that is not posted", async () => {
    const invoiceRepo = {
      findByIdInCompany: async (id: string, companyId: string) =>
        id === INVOICE && companyId === COMPANY ? ({ id: INVOICE, companyId: COMPANY, customerId: CUSTOMER, status: "draft", total: "100.0000", amountPaid: "0.0000" } as never) : (null as never),
      applyPayment: async () => ({} as never),
    };
    const repo = { getNextNumber: async () => "RCP-000001", create: async () => ({}), findById: async () => null };
    const svc = new ReceiptService(repo as never, makeCustomerRepo(ownCustomer as never), invoiceRepo as never);
    const body = CreateReceiptDto.parse({ customerId: CUSTOMER, invoiceId: INVOICE, date: "2026-01-05", amount: "25.0000" });
    await expect(svc.create({ ...body, companyId: COMPANY, createdBy: USER })).rejects.toThrow("Only posted invoices can be paid");
  });

  test("receipt accepts an overdue invoice", async () => {
    const applied: string[] = [];
    const invoiceRepo = {
      findByIdInCompany: async (id: string, companyId: string) =>
        id === INVOICE && companyId === COMPANY ? ({ id: INVOICE, companyId: COMPANY, customerId: CUSTOMER, status: "overdue", total: "100.0000", amountPaid: "0.0000" } as never) : (null as never),
      applyPayment: async (invoiceId: string, companyId: string, amount: string) => {
        applied.push(`${invoiceId}:${companyId}:${amount}`);
        return {} as never;
      },
    };
    const repo = { getNextNumber: async () => "RCP-000001", create: async () => ({}), findById: async () => null };
    const svc = new ReceiptService(repo as never, makeCustomerRepo(ownCustomer as never), invoiceRepo as never);
    const body = CreateReceiptDto.parse({ customerId: CUSTOMER, invoiceId: INVOICE, date: "2026-01-05", amount: "25.0000" });
    const result = await svc.create({ ...body, companyId: COMPANY, createdBy: USER });
    expect(applied).toEqual([`${INVOICE}:${COMPANY}:25.0000`]);
  });

  test("receipt rejects an amount exceeding the invoice's remaining balance", async () => {
    const invoiceRepo = {
      findByIdInCompany: async (id: string, companyId: string) =>
        id === INVOICE && companyId === COMPANY ? ({ id: INVOICE, companyId: COMPANY, customerId: CUSTOMER, status: "posted", total: "100.0000", amountPaid: "60.0000" } as never) : (null as never),
      applyPayment: async () => ({} as never),
    };
    const repo = { getNextNumber: async () => "RCP-000001", create: async () => ({}), findById: async () => null };
    const svc = new ReceiptService(repo as never, makeCustomerRepo(ownCustomer as never), invoiceRepo as never);
    const body = CreateReceiptDto.parse({ customerId: CUSTOMER, invoiceId: INVOICE, date: "2026-01-05", amount: "50.0000" });
    await expect(svc.create({ ...body, companyId: COMPANY, createdBy: USER })).rejects.toThrow("exceeds the invoice's outstanding balance");
  });

  test("receipt accepts a full-settlement amount", async () => {
    const applied: string[] = [];
    const invoiceRepo = {
      findByIdInCompany: async (id: string, companyId: string) =>
        id === INVOICE && companyId === COMPANY ? ({ id: INVOICE, companyId: COMPANY, customerId: CUSTOMER, status: "posted", total: "100.0000", amountPaid: "75.0000" } as never) : (null as never),
      applyPayment: async (invoiceId: string, companyId: string, amount: string) => {
        applied.push(`${invoiceId}:${companyId}:${amount}`);
        return {} as never;
      },
    };
    const repo = { getNextNumber: async () => "RCP-000001", create: async () => ({}), findById: async () => null };
    const svc = new ReceiptService(repo as never, makeCustomerRepo(ownCustomer as never), invoiceRepo as never);
    const body = CreateReceiptDto.parse({ customerId: CUSTOMER, invoiceId: INVOICE, date: "2026-01-05", amount: "25.0000" });
    const result = await svc.create({ ...body, companyId: COMPANY, createdBy: USER });
    expect(applied).toEqual([`${INVOICE}:${COMPANY}:25.0000`]);
  });
});

describe("receipt GL posting (C7)", () => {
  test("receipt create posts a balanced cash/AR entry and stores journalEntryId", async () => {
    const applied: Array<{ invoiceId: string; companyId: string; amount: string; tx: unknown }> = [];
    const updates: Array<{ id: string; data: Record<string, unknown> }> = [];
    const posted: Array<{ data: any; tx: unknown }> = [];
    const invoiceRepo = {
      findByIdInCompany: async (id: string, companyId: string) =>
        id === INVOICE && companyId === COMPANY ? (ownInvoice as never) : (null as never),
      applyPayment: async (invoiceId: string, companyId: string, amount: string, tx: unknown) => {
        applied.push({ invoiceId, companyId, amount, tx });
        return {} as never;
      },
    };
    const repo = {
      getNextNumber: async () => "RCP-000001",
      create: async (data: any, tx: unknown) => ({ ...data, id: "rcp-1" }),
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
    const svc = new ReceiptService(repo as never, makeCustomerRepo(ownCustomer as never), invoiceRepo as never, accountRepo as never, postingEngine as never);
    const body = CreateReceiptDto.parse({ customerId: CUSTOMER, invoiceId: INVOICE, date: "2026-01-05", amount: "25.0000" });

    const result = await svc.create({ ...body, companyId: COMPANY, createdBy: USER });

    expect(applied).toEqual([{ invoiceId: INVOICE, companyId: COMPANY, amount: "25.0000", tx: "tx" }]);
    expect(posted).toHaveLength(1);
    expect(posted[0].tx).toBe("tx");
    expect(posted[0].data.companyId).toBe(COMPANY);
    expect(posted[0].data.userId).toBe(USER);
    expect(posted[0].data.type).toBe("receipt");
    expect(posted[0].data.reference).toBe("RCP-000001");
    const lines = posted[0].data.lines;
    const debit = lines.filter((l: any) => l.debit !== "0").reduce((s: number, l: any) => s + Number(l.debit), 0);
    const credit = lines.filter((l: any) => l.credit !== "0").reduce((s: number, l: any) => s + Number(l.credit), 0);
    expect(debit).toBe(credit);
    expect(lines).toEqual(expect.arrayContaining([
      expect.objectContaining({ accountId: "acct-1000", debit: "25.0000", credit: "0" }),
      expect.objectContaining({ accountId: "acct-1100", debit: "0", credit: "25.0000" }),
    ]));
    expect(updates).toEqual([{ id: "rcp-1", data: { journalEntryId: "je-1" } }]);
    expect(result.id).toBe("rcp-1");
  });

  test("receipt create rejects when the cash account is missing from the chart", async () => {
    const invoiceRepo = {
      findByIdInCompany: async () => ownInvoice as never,
      applyPayment: async () => ({} as never),
    };
    const repo = {
      getNextNumber: async () => "RCP-000001",
      create: async () => ({}),
      update: async () => ({}),
      findById: async () => null,
      withTransaction: async (fn: (tx: unknown) => Promise<unknown>) => fn("tx"),
    };
    const accountRepo = {
      findByCodeAndCompany: async (code: string) => code === "1000" ? null : ({ id: `acct-${code}`, code, companyId: COMPANY }),
    };
    const postingEngine = {
      createAndPost: async () => { throw new Error("should not post"); },
    };
    const svc = new ReceiptService(repo as never, makeCustomerRepo(ownCustomer as never), invoiceRepo as never, accountRepo as never, postingEngine as never);
    const body = CreateReceiptDto.parse({ customerId: CUSTOMER, invoiceId: INVOICE, date: "2026-01-05", amount: "25.0000" });

    await expect(svc.create({ ...body, companyId: COMPANY, createdBy: USER })).rejects.toThrow(NotFoundError);
  });

  test("collection create rejects an invoice from another tenant", async () => {
    const repo = { create: async () => ({}), findById: async () => null };
    const invoiceRepo = { findById: async () => otherInvoice as never };
    const svc = new CollectionService(repo as never, makeCustomerRepo(ownCustomer as never), invoiceRepo as never, makeUserRepo() as never);
    const body = { customerId: CUSTOMER, invoiceId: OTHER_INVOICE, notes: "call" };
    await expect(svc.create({ ...body, companyId: COMPANY, userId: USER })).rejects.toThrow(NotFoundError);
  });
});

describe("credit note / debit note GL posting", () => {
  test("credit note post creates a balanced revenue/GST/AR entry and stores journalEntryId", async () => {
    const noteRow = {
      id: "cn-1",
      companyId: COMPANY,
      status: "draft",
      number: "CN-000001",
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
      findLinesByCreditNoteId: async () => [],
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
    const svc = new CreditNoteService(repo as never, makeCustomerRepo(ownCustomer as never), accountRepo as never, postingEngine as never);

    const result = await svc.post("cn-1", COMPANY, USER);

    expect(posted).toHaveLength(1);
    expect(posted[0].tx).toBe("tx");
    expect(posted[0].data.type).toBe("credit_note");
    expect(posted[0].data.reference).toBe("CN-000001");
    const lines = posted[0].data.lines;
    const debit = lines.filter((l: any) => l.debit !== "0").reduce((s: number, l: any) => s + Number(l.debit), 0);
    const credit = lines.filter((l: any) => l.credit !== "0").reduce((s: number, l: any) => s + Number(l.credit), 0);
    expect(debit).toBe(credit);
    expect(lines).toEqual(expect.arrayContaining([
      expect.objectContaining({ accountId: "acct-4000", debit: "50.0000", credit: "0" }),
      expect.objectContaining({ accountId: "acct-2210", debit: "5.0000", credit: "0" }),
      expect.objectContaining({ accountId: "acct-1100", debit: "0", credit: "55.0000" }),
    ]));
    expect(updates).toEqual([{ id: "cn-1", data: { journalEntryId: "je-1" } }]);
    expect(result.status).toBe("posted");
  });

  test("debit note post creates a balanced AR/revenue/GST entry and stores journalEntryId", async () => {
    const noteRow = {
      id: "dn-1",
      companyId: COMPANY,
      status: "draft",
      number: "DRN-000001",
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
      findLinesByDebitNoteId: async () => [],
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
    const svc = new DebitNoteService(repo as never, makeCustomerRepo(ownCustomer as never), accountRepo as never, postingEngine as never);

    const result = await svc.post("dn-1", COMPANY, USER);

    expect(posted).toHaveLength(1);
    expect(posted[0].tx).toBe("tx");
    expect(posted[0].data.type).toBe("debit_note");
    expect(posted[0].data.reference).toBe("DRN-000001");
    const lines = posted[0].data.lines;
    const debit = lines.filter((l: any) => l.debit !== "0").reduce((s: number, l: any) => s + Number(l.debit), 0);
    const credit = lines.filter((l: any) => l.credit !== "0").reduce((s: number, l: any) => s + Number(l.credit), 0);
    expect(debit).toBe(credit);
    expect(lines).toEqual(expect.arrayContaining([
      expect.objectContaining({ accountId: "acct-1100", debit: "55.0000", credit: "0" }),
      expect.objectContaining({ accountId: "acct-4000", debit: "0", credit: "50.0000" }),
      expect.objectContaining({ accountId: "acct-2210", debit: "0", credit: "5.0000" }),
    ]));
    expect(updates).toEqual([{ id: "dn-1", data: { journalEntryId: "je-1" } }]);
    expect(result.status).toBe("posted");
  });

  test("credit note post omits the GST line when taxAmount is zero", async () => {
    const noteRow = {
      id: "cn-1",
      companyId: COMPANY,
      status: "draft",
      number: "CN-000001",
      date: "2026-01-02",
      subtotal: "50.0000",
      taxAmount: "0.0000",
      total: "50.0000",
    };
    const posted: Array<{ data: any }> = [];
    const repo = {
      findById: async () => noteRow,
      findLinesByCreditNoteId: async () => [],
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
    const svc = new CreditNoteService(repo as never, makeCustomerRepo(ownCustomer as never), accountRepo as never, postingEngine as never);

    await svc.post("cn-1", COMPANY, USER);

    expect(posted[0].data.lines).toHaveLength(2);
  });

  test("credit note post rejects when a required account is missing from the chart", async () => {
    const noteRow = {
      id: "cn-1",
      companyId: COMPANY,
      status: "draft",
      number: "CN-000001",
      date: "2026-01-02",
      subtotal: "50.0000",
      taxAmount: "5.0000",
      total: "55.0000",
    };
    const repo = {
      findById: async () => noteRow,
      findLinesByCreditNoteId: async () => [],
      updateStatusIf: async () => ({ ...noteRow, status: "posted" }),
      update: async () => ({ ...noteRow, status: "posted" }),
      withTransaction: async (fn: (tx: unknown) => Promise<unknown>) => fn("tx"),
    };
    const accountRepo = {
      findByCodeAndCompany: async (code: string) => code === "4000" ? null : ({ id: `acct-${code}`, code, companyId: COMPANY }),
    };
    const postingEngine = {
      createAndPost: async () => { throw new Error("should not post"); },
    };
    const svc = new CreditNoteService(repo as never, makeCustomerRepo(ownCustomer as never), accountRepo as never, postingEngine as never);

    await expect(svc.post("cn-1", COMPANY, USER)).rejects.toThrow(NotFoundError);
  });

  test("posted credit/debit note cannot be updated or deleted", async () => {
    const cnRepo = {
      findById: async () => ({ id: "cn-1", companyId: COMPANY, status: "posted" }),
      findLinesByCreditNoteId: async () => [],
    };
    const cnSvc = new CreditNoteService(cnRepo as never, makeCustomerRepo(ownCustomer as never));
    await expect(cnSvc.update("cn-1", UpdateCreditNoteDto.parse({ reason: "nope" }), COMPANY)).rejects.toThrow(BadRequestError);
    await expect(cnSvc.delete("cn-1", COMPANY)).rejects.toThrow(BadRequestError);

    const dnRepo = {
      findById: async () => ({ id: "dn-1", companyId: COMPANY, status: "posted" }),
      findLinesByDebitNoteId: async () => [],
    };
    const dnSvc = new DebitNoteService(dnRepo as never, makeCustomerRepo(ownCustomer as never));
    await expect(dnSvc.update("dn-1", UpdateDebitNoteDto.parse({ reason: "nope" }), COMPANY)).rejects.toThrow(BadRequestError);
    await expect(dnSvc.delete("dn-1", COMPANY)).rejects.toThrow(BadRequestError);
  });
});

describe("atomic status transitions (C3)", () => {
  test("invoice post only succeeds once from draft", async () => {
    const repo = {
      findById: async () => ({ id: INVOICE, companyId: COMPANY, status: "posted" }),
      updateStatusIf: async () => null as never,
      findLinesByInvoiceId: async () => [],
    };
    const svc = new InvoiceService(repo as never, makeCustomerRepo(ownCustomer as never));
    await expect(svc.post(INVOICE, COMPANY, USER)).rejects.toThrow(BadRequestError);
  });

  test("invoice post creates a balanced GL entry and stores journalEntryId", async () => {
    const invoiceRow = {
      id: INVOICE,
      companyId: COMPANY,
      status: "draft",
      number: "INV-0001",
      date: "2026-01-05",
      subtotal: "100.0000",
      taxAmount: "10.0000",
      total: "110.0000",
    };
    const updates: Array<{ id: string; data: Record<string, unknown> }> = [];
    const posted: Array<{ data: any; tx: unknown }> = [];
    let row = { ...invoiceRow };
    const repo = {
      findById: async () => row,
      updateStatusIf: async () => { row = { ...row, status: "posted" }; return row; },
      update: async (id: string, data: Record<string, unknown>) => { updates.push({ id, data }); row = { ...row, ...data }; return row; },
      findLinesByInvoiceId: async () => [],
      withTransaction: async (fn: (tx: unknown) => Promise<unknown>) => fn("tx"),
    };
    const accountRepo = {
      findByCodeAndCompany: async (code: string) => ({ id: `acct-${code}`, code, companyId: COMPANY }),
    };
    const postingEngine = {
      createAndPost: async (data: any, tx: unknown) => { posted.push({ data, tx }); return { id: "je-1", ...data }; },
    };
    const svc = new InvoiceService(repo as never, makeCustomerRepo(ownCustomer as never), accountRepo as never, postingEngine as never);

    const result = await svc.post(INVOICE, COMPANY, USER);

    expect(posted).toHaveLength(1);
    expect(posted[0].tx).toBe("tx");
    expect(posted[0].data.companyId).toBe(COMPANY);
    expect(posted[0].data.userId).toBe(USER);
    expect(posted[0].data.type).toBe("sales");
    expect(posted[0].data.reference).toBe("INV-0001");
    const lines = posted[0].data.lines;
    const debit = lines.filter((l: any) => l.debit !== "0").reduce((s: number, l: any) => s + Number(l.debit), 0);
    const credit = lines.filter((l: any) => l.credit !== "0").reduce((s: number, l: any) => s + Number(l.credit), 0);
    expect(debit).toBe(credit);
    expect(lines).toEqual(expect.arrayContaining([
      expect.objectContaining({ accountId: "acct-1100", debit: "110.0000", credit: "0" }),
      expect.objectContaining({ accountId: "acct-4000", debit: "0", credit: "100.0000" }),
      expect.objectContaining({ accountId: "acct-2210", debit: "0", credit: "10.0000" }),
    ]));
    expect(updates).toEqual([{ id: INVOICE, data: { journalEntryId: "je-1" } }]);
    expect(result.status).toBe("posted");
  });

  test("invoice post omits the tax line when taxAmount is zero", async () => {
    const invoiceRow = {
      id: INVOICE,
      companyId: COMPANY,
      status: "draft",
      number: "INV-0001",
      date: "2026-01-05",
      subtotal: "100.0000",
      taxAmount: "0.0000",
      total: "100.0000",
    };
    const posted: Array<{ data: any }> = [];
    const repo = {
      findById: async () => invoiceRow,
      updateStatusIf: async () => ({ ...invoiceRow, status: "posted" }),
      update: async () => ({ ...invoiceRow, status: "posted" }),
      findLinesByInvoiceId: async () => [],
      withTransaction: async (fn: (tx: unknown) => Promise<unknown>) => fn("tx"),
    };
    const accountRepo = {
      findByCodeAndCompany: async (code: string) => ({ id: `acct-${code}`, code, companyId: COMPANY }),
    };
    const postingEngine = {
      createAndPost: async (data: any, tx: unknown) => { posted.push({ data }); return { id: "je-2", ...data }; },
    };
    const svc = new InvoiceService(repo as never, makeCustomerRepo(ownCustomer as never), accountRepo as never, postingEngine as never);

    await svc.post(INVOICE, COMPANY, USER);

    expect(posted[0].data.lines).toHaveLength(2);
  });

  test("invoice post rejects when a required account is missing from the chart", async () => {
    const invoiceRow = {
      id: INVOICE,
      companyId: COMPANY,
      status: "draft",
      number: "INV-0001",
      date: "2026-01-05",
      subtotal: "100.0000",
      taxAmount: "10.0000",
      total: "110.0000",
    };
    const repo = {
      findById: async () => invoiceRow,
      updateStatusIf: async () => ({ ...invoiceRow, status: "posted" }),
      update: async () => ({ ...invoiceRow, status: "posted" }),
      findLinesByInvoiceId: async () => [],
      withTransaction: async (fn: (tx: unknown) => Promise<unknown>) => fn("tx"),
    };
    const accountRepo = {
      findByCodeAndCompany: async (code: string) => code === "4000" ? null : ({ id: `acct-${code}`, code, companyId: COMPANY }),
    };
    const postingEngine = {
      createAndPost: async () => { throw new Error("should not post"); },
    };
    const svc = new InvoiceService(repo as never, makeCustomerRepo(ownCustomer as never), accountRepo as never, postingEngine as never);

    await expect(svc.post(INVOICE, COMPANY, USER)).rejects.toThrow(NotFoundError);
  });

  test("quote accept only succeeds from draft", async () => {
    const repo = {
      findById: async () => ({ id: "q1", companyId: COMPANY, status: "accepted" }),
      updateStatusIf: async () => null as never,
      findLinesByQuoteId: async () => [],
    };
    const svc = new QuoteService(repo as never, makeCustomerRepo(ownCustomer as never));
    await expect(svc.accept("q1", COMPANY)).rejects.toThrow(BadRequestError);
  });

  test("sales order draft -> confirmed is allowed", async () => {
    let status = "draft";
    const repo = {
      findById: async () => ({ id: "so-1", companyId: COMPANY, status }),
      updateStatusIf: async (_id: string, from: string, to: string) => {
        if (status !== from) return null as never;
        status = to;
        return { id: "so-1", status: to };
      },
      findLinesByOrderId: async () => [],
    };
    const svc = new SalesOrderService(repo as never, makeCustomerRepo(ownCustomer as never), makeProductRepo() as never);
    const result = await svc.updateStatus("so-1", "confirmed", COMPANY);
    expect(result.status).toBe("confirmed");
  });

  test("sales order confirmed -> confirmed is rejected", async () => {
    const repo = {
      findById: async () => ({ id: "so-1", companyId: COMPANY, status: "confirmed" }),
      updateStatusIf: async () => null as never,
      findLinesByOrderId: async () => [],
    };
    const svc = new SalesOrderService(repo as never, makeCustomerRepo(ownCustomer as never) as never, makeProductRepo() as never);
    await expect(svc.updateStatus("so-1", "confirmed", COMPANY)).rejects.toThrow(BadRequestError);
  });
});
