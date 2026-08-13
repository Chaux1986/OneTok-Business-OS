import { describe, expect, test } from "bun:test";
import { NotFoundError } from "@onetok/shared";
import { WorkflowTransitionService } from "../modules/workflow/services/transition.service.js";
import { WorkflowTriggerService } from "../modules/workflow/services/trigger.service.js";
import { WorkflowApprovalService } from "../modules/workflow/services/approval.service.js";
import { WorkflowService } from "../modules/workflow/services/workflow.service.js";
import type { WorkflowTransitionRepository } from "../modules/workflow/repositories/transition.repository.js";
import type { WorkflowTriggerRepository } from "../modules/workflow/repositories/trigger.repository.js";
import type { WorkflowApprovalRepository } from "../modules/workflow/repositories/approval.repository.js";
import type { WorkflowRepository } from "../modules/workflow/repositories/workflow.repository.js";

const COMPANY = "c1";
const OTHER_COMPANY = "c2";
const WORKFLOW = "wf-1";
const OTHER_WORKFLOW = "wf-2";
const TRANSITION = "tr-1";
const TRIGGER = "tg-1";

const transitionRow = (companyId: string, workflowId: string) => ({
  id: TRANSITION,
  workflowId,
  fromStepId: "s1",
  toStepId: "s2",
  condition: null,
  createdAt: new Date(),
});

const triggerRow = (companyId: string, workflowId: string) => ({
  id: TRIGGER,
  companyId,
  workflowId,
  eventType: "sales.invoice.posted",
  config: null,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
});

describe("WorkflowTransitionService (cross-tenant)", () => {
  test("listByWorkflow scopes the query to the caller company", async () => {
    const calls: Array<[string, string]> = [];
    const repo = {
      findByWorkflowIdInCompany: async (workflowId: string, companyId: string) => {
        calls.push([workflowId, companyId]);
        return [];
      },
    } as unknown as WorkflowTransitionRepository;
    const svc = new WorkflowTransitionService(repo);

    await svc.listByWorkflow(WORKFLOW, COMPANY);
    expect(calls).toEqual([[WORKFLOW, COMPANY]]);
  });

  test("getById uses the company-scoped lookup and rejects cross-tenant transitions", async () => {
    const repo = {
      findByIdInCompany: async (_id: string, companyId: string) =>
        companyId === COMPANY ? transitionRow(COMPANY, WORKFLOW) : null,
    } as unknown as WorkflowTransitionRepository;
    const svc = new WorkflowTransitionService(repo);

    await expect(svc.getById(TRANSITION, OTHER_COMPANY)).rejects.toBeInstanceOf(NotFoundError);
    const own = await svc.getById(TRANSITION, COMPANY);
    expect(own.workflowId).toBe(WORKFLOW);
  });

  test("update rejects a transition that belongs to another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as WorkflowTransitionRepository;
    const svc = new WorkflowTransitionService(repo);

    await expect(svc.update(TRANSITION, { condition: "x" }, OTHER_COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("delete rejects a transition that belongs to another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as WorkflowTransitionRepository;
    const svc = new WorkflowTransitionService(repo);

    await expect(svc.delete(TRANSITION, OTHER_COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("create keeps the caller company and supplied workflow", async () => {
    const created: Array<Record<string, unknown>> = [];
    const repo = {
      create: async (data: Record<string, unknown>) => {
        created.push(data);
        return data;
      },
    } as unknown as WorkflowTransitionRepository;
    const svc = new WorkflowTransitionService(repo);

    await svc.create({ workflowId: WORKFLOW, companyId: COMPANY } as never);
    expect(created[0]).toMatchObject({ workflowId: WORKFLOW, companyId: COMPANY });
  });
});

describe("WorkflowTriggerService (cross-tenant)", () => {
  test("listByWorkflow scopes the query to the caller company", async () => {
    const calls: Array<[string, string]> = [];
    const repo = {
      findByWorkflowIdInCompany: async (workflowId: string, companyId: string) => {
        calls.push([workflowId, companyId]);
        return [];
      },
    } as unknown as WorkflowTriggerRepository;
    const svc = new WorkflowTriggerService(repo);

    await svc.listByWorkflow(WORKFLOW, COMPANY);
    expect(calls).toEqual([[WORKFLOW, COMPANY]]);
  });

  test("getById rejects a trigger owned by another company", async () => {
    const repo = {
      findById: async () => triggerRow(OTHER_COMPANY, OTHER_WORKFLOW),
    } as unknown as WorkflowTriggerRepository;
    const svc = new WorkflowTriggerService(repo);

    await expect(svc.getById(TRIGGER, COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("WorkflowApprovalService (cross-tenant)", () => {
  const approvalRow = (companyId: string) => ({
    id: "ap-1",
    companyId,
    entityType: null,
    entityId: null,
    requestedBy: null,
    approverName: null,
    status: "pending",
    priority: "medium",
    dueDate: null,
    comments: null,
    createdAt: new Date(),
  });

  test("getById rejects an approval owned by another company", async () => {
    const repo = {
      findByIdInCompany: async (_id: string, companyId: string) => (companyId === OTHER_COMPANY ? approvalRow(OTHER_COMPANY) : null),
    } as unknown as WorkflowApprovalRepository;
    const svc = new WorkflowApprovalService(repo);

    await expect(svc.getById("ap-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
    const own = await svc.getById("ap-1", OTHER_COMPANY);
    expect(own.status).toBe("pending");
  });

  test("update rejects an approval owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as WorkflowApprovalRepository;
    const svc = new WorkflowApprovalService(repo);

    await expect(svc.update("ap-1", { status: "approved" }, COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("delete rejects an approval owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as WorkflowApprovalRepository;
    const svc = new WorkflowApprovalService(repo);

    await expect(svc.delete("ap-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("WorkflowService (cross-tenant)", () => {
  const workflowRow = (companyId: string) => ({
    id: WORKFLOW,
    companyId,
    name: "Approval flow",
    description: null,
    entityType: null,
    triggerEvent: null,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  test("getById uses the company-scoped lookup and rejects cross-tenant workflows", async () => {
    const repo = {
      findByIdInCompany: async (_id: string, companyId: string) => (companyId === OTHER_COMPANY ? workflowRow(OTHER_COMPANY) : null),
    } as unknown as WorkflowRepository;
    const svc = new WorkflowService(repo);

    await expect(svc.getById(WORKFLOW, COMPANY)).rejects.toBeInstanceOf(NotFoundError);
    const own = await svc.getById(WORKFLOW, OTHER_COMPANY);
    expect(own.name).toBe("Approval flow");
  });

  test("update rejects a workflow owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as WorkflowRepository;
    const svc = new WorkflowService(repo);

    await expect(svc.update(WORKFLOW, { name: "renamed" }, COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("delete rejects a workflow owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as WorkflowRepository;
    const svc = new WorkflowService(repo);

    await expect(svc.delete(WORKFLOW, COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});
