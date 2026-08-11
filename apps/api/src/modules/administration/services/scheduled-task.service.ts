import { NotFoundError } from "@onetok/shared";
import type { ScheduledTaskRepository } from "../repositories/scheduled-task.repository.js";
import type { CreateScheduledTaskDtoType } from "../dto/scheduled-task.dto.js";

export class ScheduledTaskService {
  constructor(private readonly repo: ScheduledTaskRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const task = await this.repo.findById(id);
    if (!task || task.companyId !== companyId) throw new NotFoundError("Scheduled task not found");
    return task;
  }

  async create(data: CreateScheduledTaskDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      name: data.name,
      taskType: data.taskType || null,
      cronExpression: data.cronExpression || null,
      lastRunAt: data.lastRunAt ? new Date(data.lastRunAt) : null,
      nextRunAt: data.nextRunAt ? new Date(data.nextRunAt) : null,
      status: data.status || "active",
      isActive: data.isActive ?? true,
    });
  }

  async update(id: string, data: Partial<CreateScheduledTaskDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Scheduled task not found");
    return this.repo.update(id, {
      ...data,
      lastRunAt: data.lastRunAt ? new Date(data.lastRunAt) : undefined,
      nextRunAt: data.nextRunAt ? new Date(data.nextRunAt) : undefined,
    });
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Scheduled task not found");
    return this.repo.delete(id);
  }
}
