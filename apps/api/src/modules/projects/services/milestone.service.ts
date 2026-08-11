import { NotFoundError } from "@onetok/shared";
import type { MilestoneRepository } from "../repositories/milestone.repository.js";
import type { ProjectRepository } from "../repositories/project.repository.js";
import type { CreateMilestoneDtoType } from "../dto/milestone.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class MilestoneService {
  constructor(
    private readonly repo: MilestoneRepository,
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
    const milestone = await this.repo.findByIdInCompany(id, companyId);
    if (!milestone) throw new NotFoundError("Milestone not found");
    return milestone;
  }

  async create(data: CreateMilestoneDtoType & { companyId: string }) {
    const project = await this.projectRepo.findById(data.projectId);
    if (!project || project.companyId !== data.companyId) throw new NotFoundError("Project not found");
    return this.repo.create({
      projectId: data.projectId,
      name: data.name,
      description: data.description || null,
      dueDate: data.dueDate || null,
      status: data.status || "pending",
      progress: data.progress ?? 0,
      notes: data.notes || null,
    });
  }

  async update(id: string, data: Partial<CreateMilestoneDtoType>, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Milestone not found");
    const clean = sanitizeUpdate(data, { nullEmpty: ["description", "dueDate", "notes"] });
    return this.repo.update(id, {
      projectId: clean.projectId,
      name: clean.name,
      description: clean.description,
      dueDate: clean.dueDate,
      status: clean.status,
      progress: clean.progress,
      notes: clean.notes,
    });
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Milestone not found");
    return this.repo.delete(id);
  }
}
