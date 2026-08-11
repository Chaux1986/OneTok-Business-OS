import { NotFoundError } from "@onetok/shared";
import type { DealRepository } from "../repositories/deal.repository.js";
import type { CreateDealDtoType } from "../dto/deal.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class DealService {
  constructor(private readonly repo: DealRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const deal = await this.repo.findById(id);
    if (!deal || deal.companyId !== companyId) throw new NotFoundError("Deal not found");
    return deal;
  }

  async create(data: CreateDealDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      accountId: data.accountId || null,
      name: data.name,
      stage: data.stage || "prospecting",
      amount: data.amount !== undefined ? String(data.amount) : "0",
      currency: data.currency || "PGK",
      probability: data.probability ?? 0,
      expectedCloseDate: data.expectedCloseDate || null,
      assignedTo: data.assignedTo || null,
      description: data.description || null,
    });
  }

  async update(id: string, data: Partial<CreateDealDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Deal not found");
    const clean = sanitizeUpdate(data, { nullEmpty: ["expectedCloseDate", "assignedTo", "description"], dropEmpty: ["accountId"] });
    return this.repo.update(id, {
      accountId: clean.accountId,
      name: clean.name,
      stage: clean.stage,
      amount: clean.amount !== undefined ? String(clean.amount) : undefined,
      currency: clean.currency,
      probability: clean.probability,
      expectedCloseDate: clean.expectedCloseDate,
      assignedTo: clean.assignedTo,
      description: clean.description,
    });
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Deal not found");
    return this.repo.delete(id);
  }
}
