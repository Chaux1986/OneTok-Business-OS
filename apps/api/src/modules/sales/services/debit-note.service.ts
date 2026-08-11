import {
  NotFoundError,
} from "@onetok/shared";

import type { DebitNoteRepository } from "../repositories/debit-note.repository.js";
import type { CustomerRepository } from "../repositories/customer.repository.js";
import type { CreateDebitNoteDtoType, UpdateDebitNoteDtoType } from "../dto/debit-note.dto.js";
import { addDecimal, divDecimal, mulDecimal } from "../../accounting/money.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class DebitNoteService {
  constructor(
    private readonly repo: DebitNoteRepository,
    private readonly customerRepo: CustomerRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByCustomer(customerId: string, companyId: string) {
    return this.repo.findByCustomerId(customerId, companyId);
  }

  async getById(id: string, companyId: string) {
    const note = await this.repo.findById(id);
    if (!note || note.companyId !== companyId) throw new NotFoundError("Debit note not found");
    const lines = await this.repo.findLinesByDebitNoteId(id);
    return { ...note, lines };
  }

  async create(data: CreateDebitNoteDtoType & { companyId: string; userId: string }) {
    const customer = await this.customerRepo.findById(data.customerId);
    if (!customer || customer.companyId !== data.companyId) throw new NotFoundError("Customer not found");
    const number = await this.repo.getNextNumber(data.companyId);

    let subtotal = "0";
    let taxAmount = "0";

    const lineData = data.lines.map((line) => {
      const quantity = line.quantity || "1";
      const unitPrice = line.unitPrice || "0";
      const taxRate = line.taxRate || "10";

      const lineSubtotal = mulDecimal(quantity, unitPrice);
      const lineTax = mulDecimal(lineSubtotal, divDecimal(taxRate, "100"));
      const lineTotal = addDecimal(lineSubtotal, lineTax);

      subtotal = addDecimal(subtotal, lineSubtotal);
      taxAmount = addDecimal(taxAmount, lineTax);

      return {
        description: line.description,
        quantity,
        unitPrice,
        taxRate,
        total: lineTotal,
      };
    });

    const total = addDecimal(subtotal, taxAmount);

    const note = await this.repo.create({
      companyId: data.companyId,
      customerId: data.customerId,
      number,
      date: data.date,
      reason: data.reason || null,
      status: "draft",
      subtotal,
      taxAmount,
      total,
      createdBy: data.userId,
    });

    for (const line of lineData) {
      await this.repo.createLine({ ...line, debitNoteId: note.id });
    }

    return this.getById(note.id, data.companyId);
  }

  async update(id: string, data: UpdateDebitNoteDtoType, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Debit note not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["reason"], dropEmpty: ["date"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Debit note not found");
    await this.repo.delete(id);
  }
}
