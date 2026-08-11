import { NotFoundError } from "@onetok/shared";
import type { CashbookRepository } from "../repositories/cashbook.repository.js";
import type { CreateCashbookEntryDtoType, UpdateCashbookEntryDtoType } from "../dto/cashbook.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class CashbookService {
  constructor(private readonly repo: CashbookRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const item = await this.repo.findById(id);
    if (!item || item.companyId !== companyId) throw new NotFoundError("Cashbook entry not found");
    return item;
  }

  async create(data: CreateCashbookEntryDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      date: new Date(data.date),
      type: data.type,
      description: data.description || null,
      category: data.category || null,
      payee: data.payee || null,
      amount: data.amount,
      paymentMethod: data.paymentMethod || null,
      reference: data.reference || null,
    });
  }

  async update(id: string, data: UpdateCashbookEntryDtoType & { companyId: string }) {
    const item = await this.repo.findById(id);
    if (!item || item.companyId !== data.companyId) throw new NotFoundError("Cashbook entry not found");

    const clean = sanitizeUpdate(data, { nullEmpty: ["description", "category", "payee", "reference", "paymentMethod"], dropEmpty: ["date", "amount"] });
    const updateData = {
      ...(clean.date !== undefined && { date: new Date(clean.date as string) }),
      ...(clean.type !== undefined && { type: clean.type }),
      ...(clean.description !== undefined && { description: clean.description }),
      ...(clean.category !== undefined && { category: clean.category }),
      ...(clean.payee !== undefined && { payee: clean.payee }),
      ...(clean.amount !== undefined && { amount: clean.amount }),
      ...(clean.paymentMethod !== undefined && { paymentMethod: clean.paymentMethod }),
      ...(clean.reference !== undefined && { reference: clean.reference }),
    };
    return this.repo.update(id, updateData);
  }

  async delete(id: string, companyId: string) {
    const item = await this.repo.findById(id);
    if (!item || item.companyId !== companyId) throw new NotFoundError("Cashbook entry not found");
    return this.repo.delete(id);
  }
}
