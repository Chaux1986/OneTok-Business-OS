import { NotFoundError } from "@onetok/shared";
import type { IntegrationProviderRepository } from "../repositories/provider.repository.js";
import type { CreateIntegrationProviderDtoType } from "../dto/provider.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class IntegrationProviderService {
  constructor(private readonly repo: IntegrationProviderRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const provider = await this.repo.findById(id);
    if (!provider || provider.companyId !== companyId) throw new NotFoundError("Integration provider not found");
    return provider;
  }

  async create(data: CreateIntegrationProviderDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      name: data.name,
      type: data.type || null,
      description: data.description || null,
      isActive: data.isActive ?? true,
    });
  }

  async update(id: string, data: Record<string, unknown>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Integration provider not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["description"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Integration provider not found");
    return this.repo.delete(id);
  }
}
