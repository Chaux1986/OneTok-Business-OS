import { NotFoundError } from "@onetok/shared";
import type { IntegrationLogRepository } from "../repositories/log.repository.js";
import type { CreateIntegrationLogDtoType } from "../dto/log.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class IntegrationLogService {
  constructor(private readonly repo: IntegrationLogRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByIntegration(integrationId: string, companyId: string) {
    return this.repo.findByIntegrationIdInCompany(integrationId, companyId);
  }

  async getById(id: string, companyId: string) {
    const log = await this.repo.findById(id);
    if (!log || log.companyId !== companyId) throw new NotFoundError("Integration log not found");
    return log;
  }

  async create(data: CreateIntegrationLogDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      integrationId: data.integrationId || null,
      direction: data.direction || "outbound",
      status: data.status || "success",
      message: data.message || null,
      ranAt: data.ranAt ? new Date(data.ranAt) : null,
    });
  }

  async update(id: string, data: Record<string, unknown>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Integration log not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["integrationId", "message"], dropEmpty: ["ranAt"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Integration log not found");
    return this.repo.delete(id);
  }
}
