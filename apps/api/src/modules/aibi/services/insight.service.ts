import { NotFoundError } from "@onetok/shared";
import type { InsightRepository } from "../repositories/insight.repository.js";
import type { CreateInsightDtoType } from "../dto/insight.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class InsightService {
  constructor(private readonly repo: InsightRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const insight = await this.repo.findById(id);
    if (!insight || insight.companyId !== companyId) throw new NotFoundError("Insight not found");
    return insight;
  }

  async create(data: CreateInsightDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      title: data.title,
      description: data.description || null,
      insightType: data.insightType || null,
      data: data.data || null,
      isActive: data.isActive ?? true,
    });
  }

  async update(id: string, data: Partial<CreateInsightDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Insight not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["description", "insightType", "data"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Insight not found");
    return this.repo.delete(id);
  }
}
