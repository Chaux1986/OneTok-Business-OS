import { NotFoundError } from "@onetok/shared";
import type { SecurityEventRepository } from "../repositories/event.repository.js";
import type { CreateSecurityEventDtoType, UpdateSecurityEventDtoType } from "../dto/event.dto.js";

export class SecurityEventService {
  constructor(private readonly repo: SecurityEventRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const event = await this.repo.findById(id);
    if (!event || event.companyId !== companyId) throw new NotFoundError("Security event not found");
    return event;
  }

  async create(data: CreateSecurityEventDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      eventType: data.eventType,
      severity: data.severity || "info",
      source: data.source || null,
      details: data.details || null,
      occurredAt: data.occurredAt ? new Date(data.occurredAt) : new Date(),
    });
  }

  async update(id: string, data: UpdateSecurityEventDtoType, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Security event not found");
    return this.repo.update(id, {
      eventType: data.eventType,
      severity: data.severity,
      source: data.source,
      details: data.details,
      occurredAt: data.occurredAt ? new Date(data.occurredAt) : undefined,
    });
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Security event not found");
    return this.repo.delete(id);
  }
}
