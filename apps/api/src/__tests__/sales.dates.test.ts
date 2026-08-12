import { describe, expect, test } from "bun:test";
import { CollectionService } from "../modules/sales/services/collection.service.js";
import { CreditNoteService } from "../modules/sales/services/credit-note.service.js";
import { DebitNoteService } from "../modules/sales/services/debit-note.service.js";
import { DeliveryNoteService } from "../modules/sales/services/delivery-note.service.js";
import { CustomerService } from "../modules/sales/services/customer.service.js";
import { CustomerGroupService } from "../modules/sales/services/customer-group.service.js";
import { CustomerPricingService } from "../modules/sales/services/customer-pricing.service.js";
import { DiscountService } from "../modules/sales/services/discount.service.js";
import { PromotionService } from "../modules/sales/services/promotion.service.js";
import { SalesTargetService } from "../modules/sales/services/sales-target.service.js";
import { SalesPerformanceService } from "../modules/sales/services/sales-performance.service.js";
import { CreateInvoiceDto } from "../modules/sales/dto/invoice.dto.js";
import { CreateQuoteDto } from "../modules/sales/dto/invoice.dto.js";
import { CreateReceiptDto } from "../modules/sales/dto/invoice.dto.js";
import { CreateCreditNoteDto } from "../modules/sales/dto/credit-note.dto.js";
import { CreateDebitNoteDto } from "../modules/sales/dto/debit-note.dto.js";
import { CreateDeliveryNoteDto } from "../modules/sales/dto/delivery-note.dto.js";
import { CreatePromotionDto } from "../modules/sales/dto/promotion.dto.js";
import { CreateSalesOrderDto } from "../modules/sales/dto/sales.dto.js";
import { CreateCustomerDto } from "../modules/sales/dto/customer.dto.js";
import { sanitizeUpdate } from "../modules/common/sanitize.js";

const COMPANY = "c1";

function updateRecorder(rows: Array<{ id: string; companyId: string; status?: string }>) {
  const received: { id: string; data: Record<string, unknown> }[] = [];
  const repo = {
    findById: async (id: string) => rows.find((r) => r.id === id) ?? null,
    findByIdInCompany: async (id: string) => rows.find((r) => r.id === id) ?? null,
    findByCodeAndCompany: async () => null,
    findByCode: async () => null,
    create: async (data: unknown) => data,
    update: async (id: string, data: Record<string, unknown>) => {
      received.push({ id, data });
      return data;
    },
  };
  return { received, repo };
}

describe("sales update empty-string normalization", () => {
  test("collection update nulls empty text and drops empty date", async () => {
    const { repo, received } = updateRecorder([{ id: "c1", companyId: COMPANY }]);
    await new CollectionService(repo as never, null as never, null as never, null as never).update(
      "c1",
      { notes: "", contactMethod: "", followUpDate: "" },
      COMPANY,
    );
    expect(received[0].data.notes).toBeNull();
    expect(received[0].data.contactMethod).toBeNull();
    expect(received[0].data.followUpDate).toBeUndefined();
  });

  test("credit note update nulls empty reason and drops empty date", async () => {
    const { repo, received } = updateRecorder([{ id: "cn1", companyId: COMPANY, status: "draft" }]);
    await new CreditNoteService(repo as never, null as never).update("cn1", { reason: "", date: "" }, COMPANY);
    expect(received[0].data.reason).toBeNull();
    expect(received[0].data.date).toBeUndefined();
  });

  test("debit note update nulls empty reason and drops empty date", async () => {
    const { repo, received } = updateRecorder([{ id: "dn1", companyId: COMPANY, status: "draft" }]);
    await new DebitNoteService(repo as never, null as never).update("dn1", { reason: "", date: "" }, COMPANY);
    expect(received[0].data.reason).toBeNull();
    expect(received[0].data.date).toBeUndefined();
  });

  test("delivery note update nulls empty text and drops empty date", async () => {
    const { repo, received } = updateRecorder([{ id: "d1", companyId: COMPANY }]);
    await new DeliveryNoteService(repo as never, null as never).update(
      "d1",
      { notes: "", reference: "", date: "" },
      COMPANY,
    );
    expect(received[0].data.notes).toBeNull();
    expect(received[0].data.reference).toBeNull();
    expect(received[0].data.date).toBeUndefined();
  });

  test("customer update nulls empty text and drops empty credit limit", async () => {
    const { repo, received } = updateRecorder([{ id: "cu1", companyId: COMPANY }]);
    await new CustomerService(repo as never).update("cu1", { email: "", address: "", creditLimit: "" }, COMPANY);
    expect(received[0].data.email).toBeNull();
    expect(received[0].data.address).toBeNull();
    expect(received[0].data.creditLimit).toBeUndefined();
  });

  test("customer group update nulls empty description and drops empty color", async () => {
    const { repo, received } = updateRecorder([{ id: "cg1", companyId: COMPANY }]);
    await new CustomerGroupService(repo as never).update("cg1", { description: "", color: "" }, COMPANY);
    expect(received[0].data.description).toBeNull();
    expect(received[0].data.color).toBeUndefined();
  });

  test("discount update nulls empty description and drops empty money/date", async () => {
    const { repo, received } = updateRecorder([{ id: "di1", companyId: COMPANY }]);
    await new DiscountService(repo as never, null as never, null as never).update(
      "di1",
      COMPANY,
      { description: "", value: "", startDate: "", endDate: "" },
    );
    expect(received[0].data.description).toBeNull();
    expect(received[0].data.value).toBeUndefined();
    expect(received[0].data.startDate).toBeUndefined();
    expect(received[0].data.endDate).toBeUndefined();
  });

  test("promotion update nulls empty description and drops empty money/date", async () => {
    const { repo, received } = updateRecorder([{ id: "p1", companyId: COMPANY }]);
    await new PromotionService(repo as never).update(
      "p1",
      COMPANY,
      { description: "", value: "", minOrderAmount: "", endDate: "" },
    );
    expect(received[0].data.description).toBeNull();
    expect(received[0].data.value).toBeUndefined();
    expect(received[0].data.minOrderAmount).toBeUndefined();
    expect(received[0].data.endDate).toBeUndefined();
  });

  test("sales target update nulls empty notes and drops empty money", async () => {
    const { repo, received } = updateRecorder([{ id: "st1", companyId: COMPANY }]);
    await new SalesTargetService(repo as never, null as never).update(
      "st1",
      COMPANY,
      { notes: "", actualRevenue: "", actualOrders: "" },
    );
    expect(received[0].data.notes).toBeNull();
    expect(received[0].data.actualRevenue).toBeUndefined();
    expect(received[0].data.actualOrders).toBeUndefined();
  });

  test("customer pricing update drops empty money", async () => {
    const { repo, received } = updateRecorder([{ id: "cp1", companyId: COMPANY }]);
    await new CustomerPricingService(repo as never, null as never, null as never).update(
      "cp1",
      COMPANY,
      { unitPrice: "", minQuantity: "" },
    );
    expect(received[0].data.unitPrice).toBeUndefined();
    expect(received[0].data.minQuantity).toBeUndefined();
  });

  test("sales performance update drops empty money/date", async () => {
    const { repo, received } = updateRecorder([{ id: "sp1", companyId: COMPANY }]);
    await new SalesPerformanceService(repo as never, null as never).update(
      "sp1",
      COMPANY,
      { totalRevenue: "", avgOrderValue: "", periodStart: "" },
    );
    expect(received[0].data.totalRevenue).toBeUndefined();
    expect(received[0].data.avgOrderValue).toBeUndefined();
    expect(received[0].data.periodStart).toBeUndefined();
  });
});

describe("sales money-as-string and date contracts", () => {
  test("invoice date and due date reject an empty string", () => {
    expect(() =>
      CreateInvoiceDto.parse({ customerId: "11111111-1111-4111-8111-111111111111", date: "", dueDate: "2025-01-31", lines: [{ description: "x" }] }),
    ).toThrow();
    expect(() =>
      CreateInvoiceDto.parse({ customerId: "11111111-1111-4111-8111-111111111111", date: "2025-01-01", dueDate: "", lines: [{ description: "x" }] }),
    ).toThrow();
  });
  test("invoice line unit price rejects a numeric value", () => {
    expect(() =>
      CreateInvoiceDto.parse({ customerId: "11111111-1111-4111-8111-111111111111", date: "2025-01-01", dueDate: "2025-01-31", lines: [{ description: "x", unitPrice: 100 }] }),
    ).toThrow();
  });
  test("quote date rejects an empty string", () => {
    expect(() => CreateQuoteDto.parse({ customerId: "11111111-1111-4111-8111-111111111111", date: "", lines: [{ description: "x" }] })).toThrow();
  });
  test("receipt date rejects an empty string and amount rejects a numeric value", () => {
    expect(() => CreateReceiptDto.parse({ customerId: "11111111-1111-4111-8111-111111111111", date: "", amount: "50" })).toThrow();
    expect(() => CreateReceiptDto.parse({ customerId: "11111111-1111-4111-8111-111111111111", date: "2025-01-01", amount: 50 })).toThrow();
  });
  test("credit note date rejects an empty string", () => {
    expect(() => CreateCreditNoteDto.parse({ customerId: "11111111-1111-4111-8111-111111111111", date: "", lines: [{ description: "x" }] })).toThrow();
  });
  test("debit note date rejects an empty string", () => {
    expect(() => CreateDebitNoteDto.parse({ customerId: "11111111-1111-4111-8111-111111111111", date: "", lines: [{ description: "x" }] })).toThrow();
  });
  test("delivery note date rejects an empty string", () => {
    expect(() => CreateDeliveryNoteDto.parse({ customerId: "11111111-1111-4111-8111-111111111111", date: "", lines: [{ description: "x" }] })).toThrow();
  });
  test("promotion dates reject an empty string and value rejects a numeric value", () => {
    expect(() => CreatePromotionDto.parse({ code: "P1", name: "Promo", startDate: "", endDate: "2025-01-31" })).toThrow();
    expect(() => CreatePromotionDto.parse({ code: "P1", name: "Promo", startDate: "2025-01-01", endDate: "", value: 10 })).toThrow();
  });
  test("sales order date rejects an empty string", () => {
    expect(() => CreateSalesOrderDto.parse({ customerId: "11111111-1111-4111-8111-111111111111", date: "", lines: [{ productId: "11111111-1111-4111-8111-111111111111", quantity: 1 }] })).toThrow();
  });
  test("customer credit limit rejects a numeric value", () => {
    expect(() => CreateCustomerDto.parse({ code: "C1", name: "Acme", creditLimit: 100 })).toThrow();
  });
});

describe("sanitizeUpdate", () => {
  test("nulls empty text, drops empty money, ignores undefined", () => {
    const clean = sanitizeUpdate(
      { notes: "", value: "", email: undefined, status: "active" },
      { nullEmpty: ["notes"], dropEmpty: ["value"] },
    );
    expect(clean.notes).toBeNull();
    expect(clean.value).toBeUndefined();
    expect(clean.email).toBeUndefined();
    expect(clean.status).toBe("active");
  });
  test("keeps null values", () => {
    const clean = sanitizeUpdate({ notes: null }, { nullEmpty: ["notes"] });
    expect(clean.notes).toBeNull();
  });
  test("drops protected keys (tenant boundary, timestamps, credentials)", () => {
    const clean = sanitizeUpdate({
      companyId: "c2",
      id: "row-1",
      createdAt: "2026-01-01",
      updatedAt: "2026-01-02",
      deletedAt: null,
      passwordHash: "hunter2",
      password: "hunter2",
      refreshToken: "rt",
      status: "active",
      branchId: "b1",
    });
    expect(clean.companyId).toBeUndefined();
    expect(clean.id).toBeUndefined();
    expect(clean.createdAt).toBeUndefined();
    expect(clean.updatedAt).toBeUndefined();
    expect(clean.deletedAt).toBeUndefined();
    expect(clean.passwordHash).toBeUndefined();
    expect(clean.password).toBeUndefined();
    expect(clean.refreshToken).toBeUndefined();
    expect(clean.status).toBe("active");
    expect(clean.branchId).toBe("b1");
  });
  test("drops protected keys even when present in nullEmpty opts", () => {
    const clean = sanitizeUpdate({ companyId: "" }, { nullEmpty: ["companyId"] });
    expect(clean.companyId).toBeUndefined();
  });
});
