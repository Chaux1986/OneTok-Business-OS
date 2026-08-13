import { NotFoundError } from "@onetok/shared";
import type { IntegrationRepository } from "../repositories/connection.repository.js";
import type { CreateIntegrationDtoType } from "../dto/connection.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class IntegrationService {
  constructor(private readonly repo: IntegrationRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByProvider(providerId: string, companyId: string) {
    return this.repo.findByProviderIdInCompany(providerId, companyId);
  }

  async getById(id: string, companyId: string) {
    const integration = await this.repo.findById(id);
    if (!integration || integration.companyId !== companyId) throw new NotFoundError("Integration not found");
    return integration;
  }

  async create(data: CreateIntegrationDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      providerId: data.providerId || null,
      name: data.name,
      status: data.status || "disconnected",
      lastSyncedAt: data.lastSyncedAt ? new Date(data.lastSyncedAt) : null,
    });
  }

  async update(id: string, data: Record<string, unknown>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Integration not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["providerId"], dropEmpty: ["lastSyncedAt"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Integration not found");
    return this.repo.delete(id);
  }
}
