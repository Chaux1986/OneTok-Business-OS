import { NotFoundError } from "@onetok/shared";
import type { WorkflowStepRepository } from "../repositories/step.repository.js";
import type { WorkflowRepository } from "../repositories/workflow.repository.js";
import type { CreateWorkflowStepDtoType } from "../dto/step.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class WorkflowStepService {
  constructor(
    private readonly repo: WorkflowStepRepository,
    private readonly workflowRepo: WorkflowRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByWorkflow(workflowId: string, companyId: string) {
    return this.repo.findByWorkflowIdInCompany(workflowId, companyId);
  }

  async getById(id: string, companyId: string) {
    const step = await this.repo.findByIdInCompany(id, companyId);
    if (!step) throw new NotFoundError("Workflow step not found");
    return step;
  }

  async create(data: CreateWorkflowStepDtoType & { companyId: string }) {
    const workflow = await this.workflowRepo.findById(data.workflowId ?? "");
    if (!workflow || workflow.companyId !== data.companyId) throw new NotFoundError("Workflow not found");
    return this.repo.create({
      companyId: data.companyId,
      workflowId: data.workflowId,
      name: data.name,
      stepOrder: data.stepOrder ?? 0,
      actionType: data.actionType || null,
      config: data.config || null,
      isActive: data.isActive ?? true,
    });
  }

  async update(id: string, data: Partial<CreateWorkflowStepDtoType>, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Workflow step not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["actionType", "config"], dropEmpty: ["stepOrder"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Workflow step not found");
    return this.repo.delete(id);
  }
}
