import { NotFoundError } from "@onetok/shared";
import type { WorkflowApprovalRepository } from "../repositories/approval.repository.js";
import type { CreateWorkflowApprovalDtoType } from "../dto/approval.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class WorkflowApprovalService {
  constructor(private readonly repo: WorkflowApprovalRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const approval = await this.repo.findById(id);
    if (!approval || approval.companyId !== companyId) throw new NotFoundError("Workflow approval not found");
    return approval;
  }

  async create(data: CreateWorkflowApprovalDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      entityType: data.entityType || null,
      entityId: data.entityId || null,
      requestedBy: data.requestedBy || null,
      approverName: data.approverName || null,
      status: data.status || "pending",
      priority: data.priority || "medium",
      dueDate: data.dueDate || null,
      comments: data.comments || null,
    });
  }

  async update(id: string, data: Partial<CreateWorkflowApprovalDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Workflow approval not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["entityType", "requestedBy", "approverName", "comments"], dropEmpty: ["dueDate"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Workflow approval not found");
    return this.repo.delete(id);
  }
}
