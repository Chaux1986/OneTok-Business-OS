import { NotFoundError } from "@onetok/shared";
import type { CampaignRepository } from "../repositories/campaign.repository.js";
import type { CreateCampaignDtoType } from "../dto/campaign.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class CampaignService {
  constructor(private readonly repo: CampaignRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const campaign = await this.repo.findById(id);
    if (!campaign || campaign.companyId !== companyId) throw new NotFoundError("Campaign not found");
    return campaign;
  }

  async create(data: CreateCampaignDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      name: data.name,
      description: data.description || null,
      type: data.type || "email",
      status: data.status || "draft",
      startDate: data.startDate || null,
      endDate: data.endDate || null,
      budget: data.budget !== undefined ? String(data.budget) : "0",
      segmentId: data.segmentId || null,
      targetCount: data.targetCount ?? 0,
      results: data.results || null,
    });
  }

  async update(id: string, data: Partial<CreateCampaignDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Campaign not found");
    const clean = sanitizeUpdate(data, { nullEmpty: ["description", "startDate", "endDate", "segmentId", "results"] });
    return this.repo.update(id, {
      name: clean.name,
      description: clean.description,
      type: clean.type,
      status: clean.status,
      startDate: clean.startDate,
      endDate: clean.endDate,
      budget: clean.budget !== undefined ? String(clean.budget) : undefined,
      segmentId: clean.segmentId,
      targetCount: clean.targetCount,
      results: clean.results,
    });
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Campaign not found");
    return this.repo.delete(id);
  }
}
