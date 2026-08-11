import { NotFoundError } from "@onetok/shared";
import type { WorkflowRepository } from "../repositories/workflow.repository.js";
import type { CreateWorkflowDtoType } from "../dto/workflow.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class WorkflowService {
  constructor(private readonly repo: WorkflowRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const workflow = await this.repo.findById(id);
    if (!workflow || workflow.companyId !== companyId) throw new NotFoundError("Workflow not found");
    return workflow;
  }

  async create(data: CreateWorkflowDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      name: data.name,
      description: data.description || null,
      entityType: data.entityType || null,
      triggerEvent: data.triggerEvent || null,
      isActive: data.isActive ?? true,
    });
  }

  async update(id: string, data: Partial<CreateWorkflowDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Workflow not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["description", "entityType", "triggerEvent"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Workflow not found");
    return this.repo.delete(id);
  }
}
