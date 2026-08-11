import { NotFoundError } from "@onetok/shared";
import type { UserActivityLogRepository } from "../repositories/activity.repository.js";
import type { CreateUserActivityDtoType } from "../dto/activity.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class UserActivityLogService {
  constructor(private readonly repo: UserActivityLogRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const log = await this.repo.findById(id);
    if (!log || log.companyId !== companyId) throw new NotFoundError("User activity log not found");
    return log;
  }

  async create(data: CreateUserActivityDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      username: data.username || null,
      action: data.action,
      entityType: data.entityType || null,
      entityId: data.entityId || null,
      details: data.details || null,
    });
  }

  async update(id: string, data: Partial<CreateUserActivityDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("User activity log not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["username", "entityType", "entityId", "details"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("User activity log not found");
    return this.repo.delete(id);
  }
}
