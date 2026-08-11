import { NotFoundError, BadRequestError } from "@onetok/shared";
import type { ApprovalWorkflowRepository } from "../repositories/approval-workflow.repository.js";
import type { CreateApprovalWorkflowDtoType, UpdateApprovalWorkflowDtoType, SubmitForApprovalDtoType, ApproveRejectDtoType } from "../dto/approval-workflow.dto.js";

export class ApprovalWorkflowService {
  constructor(private readonly repo: ApprovalWorkflowRepository) {}

  // --- Workflows ---

  async listWorkflows(companyId: string) {
    const workflows = await this.repo.findWorkflowsByCompanyId(companyId);
    const result = [];
    for (const wf of workflows) {
      const steps = await this.repo.findStepsByWorkflowId(wf.id);
      result.push({ ...wf, steps });
    }
    return result;
  }

  async getWorkflowById(id: string, companyId: string) {
    const wf = await this.repo.findWorkflowById(id);
    if (!wf || wf.companyId !== companyId) throw new NotFoundError("Workflow not found");
    const steps = await this.repo.findStepsByWorkflowId(id);
    return { ...wf, steps };
  }

  async createWorkflow(data: CreateApprovalWorkflowDtoType & { companyId: string; userId: string }) {
    const { steps, ...wfData } = data;
    const wf = await this.repo.createWorkflow({
      ...wfData,
      companyId: data.companyId,
      createdBy: data.userId,
    });
    for (const step of steps) {
      await this.repo.createStep({ ...step, workflowId: wf.id });
    }
    return this.getWorkflowById(wf.id, data.companyId);
  }

  async updateWorkflow(id: string, data: UpdateApprovalWorkflowDtoType, companyId: string) {
    const existing = await this.repo.findWorkflowById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Workflow not found");
    return this.repo.updateWorkflow(id, data);
  }

  async deleteWorkflow(id: string, companyId: string) {
    const existing = await this.repo.findWorkflowById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Workflow not found");
    await this.repo.deleteWorkflow(id);
  }

  // --- Approval Requests ---

  async listRequests(companyId: string, pendingOnly = false) {
    const requests = pendingOnly
      ? await this.repo.findPendingRequestsByCompanyId(companyId)
      : await this.repo.findRequestsByCompanyId(companyId);
    const result = [];
    for (const req of requests) {
      const actions = await this.repo.findActionsByRequestId(req.id);
      result.push({ ...req, actions });
    }
    return result;
  }

  async getRequestById(id: string, companyId: string) {
    const req = await this.repo.findRequestById(id);
    if (!req || req.companyId !== companyId) throw new NotFoundError("Approval request not found");
    const actions = await this.repo.findActionsByRequestId(id);
    const steps = await this.repo.findStepsByWorkflowId(req.workflowId);
    return { ...req, actions, steps };
  }

  async submitForApproval(data: SubmitForApprovalDtoType & { companyId: string; userId: string }) {
    const workflows = await this.repo.findWorkflowsByDocumentType(data.companyId, data.documentType);
    if (workflows.length === 0) return null;

    const wf = workflows[0];

    const existing = await this.repo.findRequestsByDocumentId(data.documentType, data.documentId);
    if (existing.length > 0) return existing[0];

    const req = await this.repo.createRequest({
      companyId: data.companyId,
      workflowId: wf.id,
      documentType: data.documentType,
      documentId: data.documentId,
      status: "pending",
      currentStep: 1,
      requestedBy: data.userId,
    });

    return this.getRequestById(req.id, data.companyId);
  }

  async approveReject(data: ApproveRejectDtoType & { requestId: string; userId: string; companyId: string }) {
    const req = await this.repo.findRequestById(data.requestId);
    if (!req || req.companyId !== data.companyId) throw new NotFoundError("Approval request not found");
    if (req.status !== "pending") throw new BadRequestError("Only pending approval requests can be actioned");

    const totalSteps = (await this.repo.findStepsByWorkflowId(req.workflowId)).length;
    const isLastStep = req.currentStep >= totalSteps;

    await this.repo.createAction({
      requestId: data.requestId,
      stepOrder: req.currentStep,
      action: data.action,
      comment: data.comment || null,
      actionedBy: data.userId,
    });

    if (data.action === "rejected") {
      return this.repo.updateRequest(data.requestId, { status: "rejected" });
    }

    if (isLastStep) {
      return this.repo.updateRequest(data.requestId, { status: "approved", currentStep: req.currentStep + 1 });
    }

    return this.repo.updateRequest(data.requestId, { currentStep: req.currentStep + 1 });
  }
}
