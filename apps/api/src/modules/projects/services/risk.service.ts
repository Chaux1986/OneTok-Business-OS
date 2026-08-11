import { NotFoundError } from "@onetok/shared";
import type { RiskRepository } from "../repositories/risk.repository.js";
import type { ProjectRepository } from "../repositories/project.repository.js";
import type { CreateRiskDtoType } from "../dto/risk.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class RiskService {
  constructor(
    private readonly repo: RiskRepository,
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
    const risk = await this.repo.findById(id);
    if (!risk || risk.companyId !== companyId) throw new NotFoundError("Risk not found");
    return risk;
  }

  async create(data: CreateRiskDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      projectId: data.projectId,
      name: data.name,
      description: data.description || null,
      impact: data.impact || "medium",
      probability: data.probability || "medium",
      status: data.status || "open",
      mitigationPlan: data.mitigationPlan || null,
      contingencyPlan: data.contingencyPlan || null,
      owner: data.owner || null,
      dueDate: data.dueDate || null,
    });
  }

  async update(id: string, data: Partial<CreateRiskDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Risk not found");
    const clean = sanitizeUpdate(data, { nullEmpty: ["description", "mitigationPlan", "contingencyPlan", "owner", "dueDate"] });
    return this.repo.update(id, {
      projectId: clean.projectId,
      name: clean.name,
      description: clean.description,
      impact: clean.impact,
      probability: clean.probability,
      status: clean.status,
      mitigationPlan: clean.mitigationPlan,
      contingencyPlan: clean.contingencyPlan,
      owner: clean.owner,
      dueDate: clean.dueDate,
    });
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Risk not found");
    return this.repo.delete(id);
  }
}
