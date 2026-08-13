import { NotFoundError } from "@onetok/shared";
import type { WorkflowTriggerRepository } from "../repositories/trigger.repository.js";
import type { CreateWorkflowTriggerDtoType } from "../dto/trigger.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class WorkflowTriggerService {
  constructor(private readonly repo: WorkflowTriggerRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByWorkflow(workflowId: string, companyId: string) {
    return this.repo.findByWorkflowIdInCompany(workflowId, companyId);
  }

  async getById(id: string, companyId: string) {
    const trigger = await this.repo.findById(id);
    if (!trigger || trigger.companyId !== companyId) throw new NotFoundError("Workflow trigger not found");
    return trigger;
  }

  async create(data: CreateWorkflowTriggerDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      eventType: data.eventType,
      workflowId: data.workflowId || null,
      config: data.config || null,
      isActive: data.isActive ?? true,
    });
  }

  async update(id: string, data: Partial<CreateWorkflowTriggerDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Workflow trigger not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["config"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Workflow trigger not found");
    return this.repo.delete(id);
  }
}
