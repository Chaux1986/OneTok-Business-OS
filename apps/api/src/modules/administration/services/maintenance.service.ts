import { NotFoundError } from "@onetok/shared";
import type { MaintenanceLogRepository } from "../repositories/maintenance.repository.js";
import type { CreateMaintenanceLogDtoType } from "../dto/maintenance.dto.js";

export class MaintenanceLogService {
  constructor(private readonly repo: MaintenanceLogRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const log = await this.repo.findById(id);
    if (!log || log.companyId !== companyId) throw new NotFoundError("Maintenance log not found");
    return log;
  }

  async create(data: CreateMaintenanceLogDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      title: data.title,
      description: data.description || null,
      category: data.category || null,
      startedAt: data.startedAt ? new Date(data.startedAt) : null,
      completedAt: data.completedAt ? new Date(data.completedAt) : null,
      status: data.status || "scheduled",
    });
  }

  async update(id: string, data: Partial<CreateMaintenanceLogDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Maintenance log not found");
    return this.repo.update(id, {
      ...data,
      startedAt: data.startedAt ? new Date(data.startedAt) : undefined,
      completedAt: data.completedAt ? new Date(data.completedAt) : undefined,
    });
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Maintenance log not found");
    return this.repo.delete(id);
  }
}
