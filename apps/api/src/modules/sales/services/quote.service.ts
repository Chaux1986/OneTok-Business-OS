import {
  NotFoundError,
  BadRequestError,
} from "@onetok/shared";

import type { QuoteRepository } from "../repositories/quote.repository.js";
import type { CustomerRepository } from "../repositories/customer.repository.js";
import type { CreateQuoteDtoType } from "../dto/invoice.dto.js";
import { addDecimal, divDecimal, mulDecimal, subDecimal } from "../../accounting/money.js";


export class QuoteService {
  constructor(
    private readonly repo: QuoteRepository,
    private readonly customerRepo: CustomerRepository,
  ) {}

  async list(companyId: string, options?: { status?: string }) {
    return this.repo.findByCompanyId(companyId, options);
  }

  async listByCustomer(customerId: string, companyId: string) {
    return this.repo.findByCustomerId(customerId, companyId);
  }

  async getById(id: string, companyId: string) {
    const quote = await this.repo.findById(id);
    if (!quote || quote.companyId !== companyId) throw new NotFoundError("Quote not found");
    const lines = await this.repo.findLinesByQuoteId(id);
    return { ...quote, lines };
  }

  async create(data: CreateQuoteDtoType & { companyId: string; userId: string }) {
    const customer = await this.customerRepo.findById(data.customerId);
    if (!customer || customer.companyId !== data.companyId) throw new NotFoundError("Customer not found");
    const number = await this.repo.getNextNumber(data.companyId);

    let subtotal = "0";
    let taxAmount = "0";

    const lines = data.lines.map((line) => {
      const quantity = line.quantity || "1";
      const unitPrice = line.unitPrice || "0";
      const discount = line.discount || "0";
      const taxRate = line.taxRate || "10";
      const lineSubtotal = subDecimal(mulDecimal(quantity, unitPrice), discount);
      const lineTax = mulDecimal(lineSubtotal, divDecimal(taxRate, "100"));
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
        total: addDecimal(lineSubtotal, lineTax),
      };
    });

    const total = addDecimal(subtotal, taxAmount);

    const quote = await this.repo.create({
      companyId: data.companyId,
      customerId: data.customerId,
      number,
      date: data.date,
      validUntil: data.validUntil || null,
      status: "draft",
      subtotal,
      taxAmount,
      total,
      description: data.description || null,
      notes: data.notes || null,
      createdBy: data.userId,
    });

    await this.repo.createLines(quote.id, lines);
    return { ...quote, lines };
  }

  async accept(id: string, companyId: string) {
    const quote = await this.repo.findById(id);
    if (!quote || quote.companyId !== companyId) throw new NotFoundError("Quote not found");
    const updated = await this.repo.updateStatusIf(id, "draft", "accepted");
    if (!updated) throw new BadRequestError("Only draft quotes can be accepted");
    return this.getById(id, companyId);
  }

  async void(id: string, companyId: string) {
    const quote = await this.repo.findById(id);
    if (!quote || quote.companyId !== companyId) throw new NotFoundError("Quote not found");
    const updated = await this.repo.updateStatusIf(id, "draft", "voided");
    if (!updated) throw new BadRequestError("Only draft quotes can be voided");
    return this.getById(id, companyId);
  }
}
