import { NotFoundError } from "@onetok/shared";
import type { WorkflowTransitionRepository } from "../repositories/transition.repository.js";
import type { CreateWorkflowTransitionDtoType } from "../dto/transition.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class WorkflowTransitionService {
  constructor(private readonly repo: WorkflowTransitionRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByWorkflow(workflowId: string, companyId: string) {
    return this.repo.findByWorkflowIdInCompany(workflowId, companyId);
  }

  async getById(id: string, companyId: string) {
    const transition = await this.repo.findByIdInCompany(id, companyId);
    if (!transition) throw new NotFoundError("Workflow transition not found");
    return transition;
  }

  async create(data: CreateWorkflowTransitionDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      workflowId: data.workflowId,
      fromStepId: data.fromStepId || null,
      toStepId: data.toStepId || null,
      condition: data.condition || null,
    });
  }

  async update(id: string, data: Partial<CreateWorkflowTransitionDtoType>, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Workflow transition not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["condition"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Workflow transition not found");
    return this.repo.delete(id);
  }
}
