import { NotFoundError } from "@onetok/shared";
import type { TimesheetRepository } from "../repositories/timesheet.repository.js";
import type { ProjectRepository } from "../repositories/project.repository.js";
import type { CreateTimesheetDtoType } from "../dto/timesheet.dto.js";

export class ProjectTimesheetService {
  constructor(
    private readonly repo: TimesheetRepository,
    private readonly projectRepo: ProjectRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByProject(projectId: string, companyId: string) {
    const project = await this.projectRepo.findById(projectId);
    if (!project || project.companyId !== companyId) throw new NotFoundError("Project not found");
    return this.repo.findByProjectId(projectId);
  }

  async getById(id: string, companyId: string) {
    const timesheet = await this.repo.findById(id);
    if (!timesheet || timesheet.companyId !== companyId) throw new NotFoundError("Timesheet not found");
    return timesheet;
  }

  async create(data: CreateTimesheetDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      projectId: data.projectId,
      employeeName: data.employeeName,
      taskDescription: data.taskDescription || null,
      date: data.date,
      hours: data.hours?.toString() || "0",
      overtimeHours: data.overtimeHours?.toString() || "0",
      status: data.status || "draft",
      approvedBy: data.approvedBy || null,
      notes: data.notes || null,
    });
  }

  async update(id: string, data: Partial<CreateTimesheetDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Timesheet not found");
    return this.repo.update(id, {
      ...data,
      hours: data.hours?.toString(),
      overtimeHours: data.overtimeHours?.toString(),
    });
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Timesheet not found");
    return this.repo.delete(id);
  }
}
