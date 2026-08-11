import { NotFoundError } from "@onetok/shared";
import type { BudgetRepository } from "../repositories/budget.repository.js";
import type { ProjectRepository } from "../repositories/project.repository.js";
import type { CreateBudgetDtoType } from "../dto/budget.dto.js";

export class ProjectBudgetService {
  constructor(
    private readonly repo: BudgetRepository,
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
    const budget = await this.repo.findById(id);
    if (!budget || budget.companyId !== companyId) throw new NotFoundError("Budget not found");
    return budget;
  }

  async create(data: CreateBudgetDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      projectId: data.projectId,
      category: data.category,
      description: data.description || null,
      plannedAmount: data.plannedAmount?.toString() || "0",
      actualAmount: data.actualAmount?.toString() || "0",
      currency: data.currency || "PGK",
      fiscalYear: data.fiscalYear || null,
      notes: data.notes || null,
    });
  }

  async update(id: string, data: Partial<CreateBudgetDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Budget not found");
    return this.repo.update(id, {
      ...data,
      plannedAmount: data.plannedAmount?.toString(),
      actualAmount: data.actualAmount?.toString(),
    });
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Budget not found");
    return this.repo.delete(id);
  }
}
