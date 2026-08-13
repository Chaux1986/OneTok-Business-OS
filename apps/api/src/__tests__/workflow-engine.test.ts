import { describe, expect, test } from "bun:test";
import { BadRequestError, NotFoundError } from "@onetok/shared";
import {
  WorkflowEngineService,
  evaluateCondition,
} from "../modules/workflow/services/workflow-engine.service.js";
import type { WorkflowRunRepository } from "../modules/workflow/repositories/workflow-run.repository.js";
import type { WorkflowRepository } from "../modules/workflow/repositories/workflow.repository.js";
import type { WorkflowStepRepository } from "../modules/workflow/repositories/step.repository.js";
import type { WorkflowTransitionRepository } from "../modules/workflow/repositories/transition.repository.js";
import type { WorkflowApprovalRepository } from "../modules/workflow/repositories/approval.repository.js";
import type { NotificationService } from "../modules/notifications/services/notification.service.js";

const COMPANY = "c1";
const OTHER_COMPANY = "c2";
const ACTOR = "u1";
const WORKFLOW = "wf-1";
const WORKFLOW_OTHER = "wf-2";
const RUN = "run-1";

const workflowRow = (id: string, companyId: string, triggerEvent: string | null = null, isActive = true) => ({
  id,
  companyId,
  name: "Flow",
  description: null,
  entityType: null,
  triggerEvent,
  isActive,
  createdAt: new Date(),
  updatedAt: new Date(),
});

const stepRow = (id: string, stepOrder: number, actionType: string | null, config: string | null = null, workflowId = WORKFLOW) => ({
  id,
  companyId: COMPANY,
  workflowId,
  name: `Step ${id}`,
  stepOrder,
  actionType,
  config,
  isActive: true,
  createdAt: new Date(),
});

const runRow = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: RUN,
  companyId: COMPANY,
  workflowId: WORKFLOW,
  entityType: "purchase_order",
  entityId: "e1",
  currentStepId: "s1",
  status: "running",
  stepHistory: [] as unknown[],
  createdBy: ACTOR,
  startedAt: new Date(),
  completedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

const approvalRow = (overrides: Partial<Record<string, unknown>> = {}) => ({
  id: "ap-1",
  companyId: COMPANY,
  runId: RUN,
  entityType: "purchase_order",
  entityId: "e1",
  requestedBy: ACTOR,
  approverName: "Approver",
  status: "pending",
  priority: "medium",
  dueDate: null,
  comments: null,
  decidedBy: null,
  decidedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

const transitionRow = (fromStepId: string, toStepId: string, condition: string | null) => ({
  id: `tr-${fromStepId}-${toStepId}`,
  workflowId: WORKFLOW,
  fromStepId,
  toStepId,
  condition,
  createdAt: new Date(),
});

interface FakeState {
  runs: Map<string, ReturnType<typeof runRow>>;
  workflows: ReturnType<typeof workflowRow>[];
  steps: Map<string, ReturnType<typeof stepRow>>;
  transitions: ReturnType<typeof transitionRow>[];
  approvals: Map<string, ReturnType<typeof approvalRow>>;
  notifications: Array<Record<string, unknown>>;
}

function buildEngine(state: FakeState) {
  const runs = {
    findByIdInCompany: async (id: string, companyId: string) => {
      const run = state.runs.get(id);
      return run && run.companyId === companyId ? run : null;
    },
    findActiveByWorkflowAndEntity: async (workflowId: string, entityType: string, entityId: string) =>
      [...state.runs.values()].find(
        (r) =>
          r.workflowId === workflowId &&
          r.entityType === entityType &&
          r.entityId === entityId &&
          ["running", "waiting_approval"].includes(r.status),
      ) ?? null,
    create: async (data: Record<string, unknown>) => {
      const row = runRow(data as never);
      row.id = "run-new";
      state.runs.set(row.id, row);
      return row;
    },
    update: async (id: string, data: Record<string, unknown>) => {
      const existing = state.runs.get(id);
      if (!existing) return null;
      const updated = { ...existing, ...data };
      state.runs.set(id, updated);
      return updated;
    },
  } as unknown as WorkflowRunRepository;

  const workflows = {
    findByIdInCompany: async (id: string, companyId: string) =>
      state.workflows.find((w) => w.id === id && w.companyId === companyId) ?? null,
    findActiveByTriggerEvent: async (companyId: string, eventType: string) =>
      state.workflows.filter((w) => w.companyId === companyId && w.triggerEvent === eventType && w.isActive),
  } as unknown as WorkflowRepository;

  const steps = {
    findById: async (id: string) => state.steps.get(id) ?? null,
    findByWorkflowId: async (workflowId: string) => [...state.steps.values()].filter((s) => s.workflowId === workflowId),
  } as unknown as WorkflowStepRepository;

  const transitions = {
    findTransitionsFromStep: async (workflowId: string, fromStepId: string) =>
      state.transitions.filter((t) => t.workflowId === workflowId && t.fromStepId === fromStepId),
  } as unknown as WorkflowTransitionRepository;

  const approvals = {
    findByIdInCompany: async (id: string, companyId: string) => {
      const approval = state.approvals.get(id);
      return approval && approval.companyId === companyId ? approval : null;
    },
    findPendingByRunId: async (runId: string) =>
      [...state.approvals.values()].find((a) => a.runId === runId && a.status === "pending") ?? null,
    create: async (data: Record<string, unknown>) => {
      const row = approvalRow(data as never);
      state.approvals.set(row.id, row);
      return row;
    },
    update: async (id: string, data: Record<string, unknown>) => {
      const existing = state.approvals.get(id);
      if (!existing) return null;
      const updated = { ...existing, ...data };
      state.approvals.set(id, updated);
      return updated;
    },
  } as unknown as WorkflowApprovalRepository;

  const notifications = {
    create: async (data: Record<string, unknown>) => {
      state.notifications.push(data);
      return data;
    },
  } as unknown as NotificationService;

  return new WorkflowEngineService({ runs, workflows, steps, transitions, approvals, notifications });
}

function baseState(): FakeState {
  return {
    runs: new Map(),
    workflows: [workflowRow(WORKFLOW, COMPANY), workflowRow(WORKFLOW_OTHER, OTHER_COMPANY)],
    steps: new Map(),
    transitions: [],
    approvals: new Map(),
    notifications: [],
  };
}

describe("evaluateCondition", () => {
  test("empty condition always passes", () => {
    expect(evaluateCondition(null, {})).toBe(true);
    expect(evaluateCondition("", {})).toBe(true);
  });

  test("invalid JSON never routes", () => {
    expect(evaluateCondition("amount > 100", {})).toBe(false);
  });

  test("compares numeric fields", () => {
    expect(evaluateCondition(JSON.stringify({ path: "amount", op: "gt", value: 100 }), { amount: 250 })).toBe(true);
    expect(evaluateCondition(JSON.stringify({ path: "amount", op: "gt", value: 100 }), { amount: 50 })).toBe(false);
    expect(evaluateCondition(JSON.stringify({ path: "amount", op: "eq", value: 50 }), { amount: 50 })).toBe(true);
  });

  test("supports in / contains / exists", () => {
    expect(evaluateCondition(JSON.stringify({ path: "status", op: "in", value: ["draft", "confirmed"] }), { status: "confirmed" })).toBe(true);
    expect(evaluateCondition(JSON.stringify({ path: "note", op: "contains", value: "rush" }), { note: "rush order" })).toBe(true);
    expect(evaluateCondition(JSON.stringify({ path: "note", op: "exists" }), {})).toBe(false);
  });

  test("supports nested and / or", () => {
    const cond = JSON.stringify({ and: [{ path: "total", op: "gte", value: 100 }, { or: [{ path: "status", op: "eq", value: "a" }, { path: "status", op: "eq", value: "b" }] }] });
    expect(evaluateCondition(cond, { total: 120, status: "b" })).toBe(true);
    expect(evaluateCondition(cond, { total: 50, status: "b" })).toBe(false);
  });
});

describe("WorkflowEngineService.start", () => {
  test("single notification step completes the run", async () => {
    const state = baseState();
    state.steps.set("s1", stepRow("s1", 0, "notification"));
    const engine = buildEngine(state);

    const run = await engine.start(WORKFLOW, "purchase_order", "e1", ACTOR, COMPANY);

    expect(run.status).toBe("completed");
    expect(run.completedAt).not.toBeNull();
    expect(state.notifications.length).toBeGreaterThanOrEqual(1);
  });

  test("approval step creates a pending approval and waits", async () => {
    const state = baseState();
    state.steps.set("s1", stepRow("s1", 0, "approval", JSON.stringify({ approverName: "Boss", message: "Please approve" })));
    const engine = buildEngine(state);

    const run = await engine.start(WORKFLOW, "purchase_order", "e1", ACTOR, COMPANY);

    expect(run.status).toBe("waiting_approval");
    const approval = [...state.approvals.values()][0];
    expect(approval).toBeDefined();
    expect(approval.status).toBe("pending");
    expect(approval.runId).toBe(run.id);
    expect(approval.approverName).toBe("Boss");
  });

  test("reuses an existing active run for the same entity", async () => {
    const state = baseState();
    state.steps.set("s1", stepRow("s1", 0, "approval"));
    state.runs.set(RUN, runRow({ status: "waiting_approval" }));
    const engine = buildEngine(state);

    const run = await engine.start(WORKFLOW, "purchase_order", "e1", ACTOR, COMPANY);

    expect(run.id).toBe(RUN);
    expect(state.approvals.size).toBe(0);
  });

  test("rejects a workflow owned by another company", async () => {
    const state = baseState();
    state.steps.set("s1", stepRow("s1", 0, null));
    const engine = buildEngine(state);

    await expect(engine.start(WORKFLOW, "purchase_order", "e1", ACTOR, OTHER_COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("rejects an inactive workflow", async () => {
    const state = baseState();
    state.workflows = [workflowRow(WORKFLOW, COMPANY, null, false)];
    state.steps.set("s1", stepRow("s1", 0, null));
    const engine = buildEngine(state);

    await expect(engine.start(WORKFLOW, "purchase_order", "e1", ACTOR, COMPANY)).rejects.toBeInstanceOf(BadRequestError);
  });

  test("routes by condition when multiple transitions exist", async () => {
    const state = baseState();
    state.steps.set("s1", stepRow("s1", 0, null));
    state.steps.set("s2", stepRow("s2", 1, "notification"));
    state.steps.set("s3", stepRow("s3", 1, "notification"));
    state.transitions.push(
      transitionRow("s1", "s2", JSON.stringify({ path: "amount", op: "gt", value: 1000 })),
      transitionRow("s1", "s3", JSON.stringify({ path: "amount", op: "lte", value: 1000 })),
    );
    const engine = buildEngine(state);

    const low = await engine.start(WORKFLOW, "purchase_order", "e1", ACTOR, COMPANY, { amount: 500 });
    expect(low.status).toBe("completed");
    expect((low.stepHistory as Array<{ stepId: string }>)[1]?.stepId).toBe("s3");

    const high = await engine.start(WORKFLOW, "purchase_order", "e2", ACTOR, COMPANY, { amount: 2500 });
    expect((high.stepHistory as Array<{ stepId: string }>)[1]?.stepId).toBe("s2");
  });

  test("completes when a step has no outgoing transition", async () => {
    const state = baseState();
    state.steps.set("s1", stepRow("s1", 0, "notification"));
    state.steps.set("s2", stepRow("s2", 1, "notification"));
    state.transitions.push(transitionRow("s1", "s2", null));
    const engine = buildEngine(state);

    const run = await engine.start(WORKFLOW, "purchase_order", "e1", ACTOR, COMPANY);

    expect(run.status).toBe("completed");
    expect((run.stepHistory as Array<{ stepId: string }>).map((h) => h.stepId)).toEqual(["s1", "s2"]);
  });

  test("fails a run when steps form a cycle", async () => {
    const state = baseState();
    state.steps.set("s1", stepRow("s1", 0, null));
    state.steps.set("s2", stepRow("s2", 1, null));
    state.transitions.push(transitionRow("s1", "s2", null), transitionRow("s2", "s1", null));
    const engine = buildEngine(state);

    const run = await engine.start(WORKFLOW, "purchase_order", "e1", ACTOR, COMPANY);

    expect(run.status).toBe("failed");
  });
});

describe("WorkflowEngineService.decide", () => {
  test("approving advances to the next step", async () => {
    const state = baseState();
    state.steps.set("s1", stepRow("s1", 0, "approval"));
    state.steps.set("s2", stepRow("s2", 1, "notification"));
    state.transitions.push(transitionRow("s1", "s2", null));
    state.approvals.set("ap-1", approvalRow());
    state.runs.set(RUN, runRow({ currentStepId: "s1", status: "waiting_approval" }));
    const engine = buildEngine(state);

    const approval = await engine.decide("ap-1", COMPANY, ACTOR, "approved", "ok");

    expect(approval?.status).toBe("approved");
    const run = state.runs.get(RUN)!;
    expect(run.status).toBe("completed");
    expect((run.stepHistory as Array<{ stepId: string }>).map((h) => h.stepId)).toEqual(["s2"]);
  });

  test("rejecting cancels the run", async () => {
    const state = baseState();
    state.steps.set("s1", stepRow("s1", 0, "approval"));
    state.approvals.set("ap-1", approvalRow());
    state.runs.set(RUN, runRow({ currentStepId: "s1", status: "waiting_approval" }));
    const engine = buildEngine(state);

    const approval = await engine.decide("ap-1", COMPANY, ACTOR, "rejected", "not now");

    expect(approval?.status).toBe("rejected");
    expect(state.runs.get(RUN)!.status).toBe("cancelled");
  });

  test("rejects deciding an approval owned by another company", async () => {
    const state = baseState();
    state.approvals.set("ap-1", approvalRow({ companyId: OTHER_COMPANY }));
    const engine = buildEngine(state);

    await expect(engine.decide("ap-1", COMPANY, ACTOR, "approved")).rejects.toBeInstanceOf(NotFoundError);
  });

  test("rejects deciding an already-decided approval", async () => {
    const state = baseState();
    state.approvals.set("ap-1", approvalRow({ status: "approved" }));
    const engine = buildEngine(state);

    await expect(engine.decide("ap-1", COMPANY, ACTOR, "approved")).rejects.toBeInstanceOf(BadRequestError);
  });
});

describe("WorkflowEngineService.publish / scoping", () => {
  test("publish starts only active workflows with a matching trigger", async () => {
    const state = baseState();
    state.workflows = [
      workflowRow("w-active", COMPANY, "sales.invoice.posted"),
      workflowRow("w-inactive", COMPANY, "sales.invoice.posted", false),
      workflowRow("w-other-event", COMPANY, "other.event"),
    ];
    state.steps.set("s1", stepRow("s1", 0, "notification", null, "w-active"));
    state.steps.set("s2", stepRow("s2", 0, "notification", null, "w-other-event"));
    const engine = buildEngine(state);

    const started = await engine.publish("sales.invoice.posted", "invoice", "inv-1", COMPANY, ACTOR);

    expect(started.map((r) => r.workflowId)).toEqual(["w-active"]);
    expect(started[0]?.status).toBe("completed");
  });

  test("advance rejects a run owned by another company", async () => {
    const state = baseState();
    state.runs.set(RUN, runRow({ companyId: OTHER_COMPANY }));
    const engine = buildEngine(state);

    await expect(engine.advance(RUN, COMPANY, ACTOR)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("cancel rejects a run owned by another company", async () => {
    const state = baseState();
    state.runs.set(RUN, runRow({ companyId: OTHER_COMPANY }));
    const engine = buildEngine(state);

    await expect(engine.cancel(RUN, COMPANY, ACTOR)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("getRun rejects a run owned by another company", async () => {
    const state = baseState();
    state.runs.set(RUN, runRow({ companyId: OTHER_COMPANY }));
    const engine = buildEngine(state);

    await expect(engine.getRun(RUN, COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});
