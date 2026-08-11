import {
  NotFoundError,
  BadRequestError,
} from "@onetok/shared";

import type { InvoiceRepository } from "../repositories/invoice.repository.js";
import type { CustomerRepository } from "../repositories/customer.repository.js";
import type { CreateInvoiceDtoType } from "../dto/invoice.dto.js";
import type { PaginationQuery } from "../../common/pagination.js";
import { addDecimal, divDecimal, mulDecimal, subDecimal } from "../../accounting/money.js";


export class InvoiceService {
  constructor(
    private readonly repo: InvoiceRepository,
    private readonly customerRepo: CustomerRepository,
  ) {}

  async list(companyId: string, pagination?: PaginationQuery) {
    const [data, total] = await Promise.all([
      this.repo.findByCompanyId(companyId, pagination),
      this.repo.countByCompanyId(companyId, pagination),
    ]);
    const { page = 1, limit = 25 } = pagination ?? {};
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async listByCustomer(customerId: string, companyId: string) {
    return this.repo.findByCustomerId(customerId, companyId);
  }

  async getById(id: string, companyId: string) {
    const invoice = await this.repo.findById(id);
    if (!invoice || invoice.companyId !== companyId) throw new NotFoundError("Invoice not found");
    const lines = await this.repo.findLinesByInvoiceId(id);
    return { ...invoice, lines };
  }

  async create(data: CreateInvoiceDtoType & { companyId: string; userId: string }) {
    const customer = await this.customerRepo.findById(data.customerId);
    if (!customer || customer.companyId !== data.companyId) throw new NotFoundError("Customer not found");
    const number = await this.repo.getNextNumber(data.companyId);

    let subtotal = "0";
    let taxAmount = "0";

    const lineData = data.lines.map((line) => {
      const quantity = line.quantity || "1";
      const unitPrice = line.unitPrice || "0";
      const discount = line.discount || "0";
      const taxRate = line.taxRate || "10";

      const lineSubtotal = subDecimal(mulDecimal(quantity, unitPrice), discount);
      const lineTax = mulDecimal(lineSubtotal, divDecimal(taxRate, "100"));
      const lineTotal = addDecimal(lineSubtotal, lineTax);

      subtotal = addDecimal(subtotal, lineSubtotal);
      taxAmount = addDecimal(taxAmount, lineTax);

      return {
        description: line.description,
        quantity,
        unitPrice,
        discount,
        taxRate,
        subtotal: lineSubtotal,
        taxAmount: lineTax,
        total: lineTotal,
      };
    });

    const total = addDecimal(subtotal, taxAmount);

    const invoice = await this.repo.create({
      companyId: data.companyId,
      customerId: data.customerId,
      number,
      date: data.date,
      dueDate: data.dueDate,
      status: "draft",
      subtotal,
      taxAmount,
      total,
      currency: data.currency || "PGK",
      description: data.description || null,
      reference: data.reference || null,
      createdBy: data.userId,
    });

    await this.repo.createLines(
      lineData.map((l) => ({ ...l, invoiceId: invoice.id })),
    );

    return this.getById(invoice.id, data.companyId);
  }

  async post(id: string, companyId: string) {
    const invoice = await this.repo.findById(id);
    if (!invoice || invoice.companyId !== companyId) throw new NotFoundError("Invoice not found");
    const updated = await this.repo.updateStatusIf(id, "draft", "posted");
    if (!updated) throw new BadRequestError("Only draft invoices can be posted");
    return this.getById(id, companyId);
  }

  async void(id: string, companyId: string) {
    const invoice = await this.repo.findById(id);
    if (!invoice || invoice.companyId !== companyId) throw new NotFoundError("Invoice not found");
    const updated = await this.repo.updateStatusIf(id, "draft", "voided");
    if (!updated) throw new BadRequestError("Only draft invoices can be voided");
    return this.getById(id, companyId);
  }
}
