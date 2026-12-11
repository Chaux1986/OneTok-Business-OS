import { BadRequestError, NotFoundError } from "@onetok/shared";
import { gtDecimal, ltDecimal } from "../../accounting/money.js";
import type { WorkflowRunRepository } from "../repositories/workflow-run.repository.js";
import type { WorkflowRepository } from "../repositories/workflow.repository.js";
import type { WorkflowStepRepository } from "../repositories/step.repository.js";
import type { WorkflowTransitionRepository } from "../repositories/transition.repository.js";
import type { WorkflowApprovalRepository } from "../repositories/approval.repository.js";
import type { NotificationService } from "../../notifications/services/notification.service.js";

interface EngineDeps {
  runs: WorkflowRunRepository;
  workflows: WorkflowRepository;
  steps: WorkflowStepRepository;
  transitions: WorkflowTransitionRepository;
  approvals: WorkflowApprovalRepository;
  notifications: NotificationService;
}

const ACTIVE_STATUSES = ["running", "waiting_approval"] as const;
const MAX_HOPS = 25;

type StepRow = NonNullable<Awaited<ReturnType<WorkflowStepRepository["findById"]>>>;
type RunRow = NonNullable<Awaited<ReturnType<WorkflowRunRepository["findById"]>>>;

export class WorkflowEngineService {
  constructor(private readonly deps: EngineDeps) {}

  async listRuns(companyId: string, status?: string) {
    return this.deps.runs.findByCompanyId(companyId, status);
  }

  async getRun(runId: string, companyId: string) {
    const run = await this.deps.runs.findByIdInCompany(runId, companyId);
    if (!run) throw new NotFoundError("Workflow run not found");
    const [workflow, currentStep] = await Promise.all([
      run.workflowId ? this.deps.workflows.findById(run.workflowId) : null,
      run.currentStepId ? this.deps.steps.findById(run.currentStepId) : null,
    ]);
    return { ...run, workflow, currentStep };
  }

  async start(
    workflowId: string,
    entityType: string,
    entityId: string,
    actorId: string,
    companyId: string,
    payload?: Record<string, unknown>,
  ) {
    const workflow = await this.deps.workflows.findByIdInCompany(workflowId, companyId);
    if (!workflow) throw new NotFoundError("Workflow not found");
    if (!workflow.isActive) throw new BadRequestError("Workflow is not active");

    const existing = await this.deps.runs.findActiveByWorkflowAndEntity(workflowId, entityType, entityId);
    if (existing) return existing;

    const firstStep = await this.firstActiveStep(workflowId);
    if (!firstStep) throw new BadRequestError("Workflow has no active steps");

    const run = await this.deps.runs.create({
      companyId,
      workflowId,
      entityType,
      entityId,
      currentStepId: firstStep.id,
      status: "running",
      createdBy: actorId,
      stepHistory: [],
    });

    return this.dispatch(run, payload ?? {}, actorId);
  }

  async publish(
    eventType: string,
    entityType: string,
    entityId: string,
    companyId: string,
    actorId: string,
    payload?: Record<string, unknown>,
  ) {
    const matches = await this.deps.workflows.findActiveByTriggerEvent(companyId, eventType);
    const started: RunRow[] = [];
    for (const workflow of matches) {
      const run = await this.start(workflow.id, entityType, entityId, actorId, companyId, payload);
      if (run) started.push(run);
    }
    return started;
  }

  async advance(runId: string, companyId: string, actorId: string, payload?: Record<string, unknown>) {
    const run = await this.deps.runs.findByIdInCompany(runId, companyId);
    if (!run) throw new NotFoundError("Workflow run not found");
    if (run.status !== "running") throw new BadRequestError("Only running workflow runs can be advanced");
    return this.dispatch(run, payload ?? {}, actorId);
  }

  async cancel(runId: string, companyId: string, actorId: string) {
    const run = await this.deps.runs.findByIdInCompany(runId, companyId);
    if (!run) throw new NotFoundError("Workflow run not found");
    if (!ACTIVE_STATUSES.includes(run.status as (typeof ACTIVE_STATUSES)[number])) {
      throw new BadRequestError("Workflow run is already finished");
    }
    return this.finish(run, "cancelled", actorId);
  }

  async decide(
    approvalId: string,
    companyId: string,
    actorId: string,
    decision: "approved" | "rejected",
    comments?: string,
  ) {
    const approval = await this.deps.approvals.findByIdInCompany(approvalId, companyId);
    if (!approval) throw new NotFoundError("Approval request not found");
    if (approval.status !== "pending") throw new BadRequestError("Approval request has already been decided");

    const now = new Date();
    await this.deps.approvals.update(approval.id, {
      status: decision,
      decidedBy: actorId,
      decidedAt: now,
      comments: comments ?? approval.comments,
    });

    const run = approval.runId ? await this.deps.runs.findByIdInCompany(approval.runId, companyId) : null;
    if (run && ACTIVE_STATUSES.includes(run.status as (typeof ACTIVE_STATUSES)[number])) {
      if (decision === "rejected") {
        await this.finish(run, "cancelled", actorId);
      } else {
        await this.resumeAfterApproval(run, actorId);
      }
    }

    return this.deps.approvals.findByIdInCompany(approval.id, companyId);
  }

  private async dispatch(run: RunRow, payload: Record<string, unknown>, actorId: string): Promise<RunRow> {
    const visited = new Set<string>();
    let current = run;

    for (let hop = 0; hop < MAX_HOPS; hop++) {
      const step = current.currentStepId ? await this.deps.steps.findById(current.currentStepId) : null;
      if (!step || step.isActive === false) return this.finish(current, "completed", actorId);

      if (visited.has(step.id)) {
        return this.fail(current, actorId, "Step cycle detected");
      }
      visited.add(step.id);

      if (step.actionType === "approval") {
        const pending = await this.deps.approvals.findPendingByRunId(current.id);
        if (!pending) {
          const cfg = parseConfig(step.config);
          await this.deps.approvals.create({
            companyId: current.companyId,
            runId: current.id,
            entityType: current.entityType,
            entityId: current.entityId,
            requestedBy: actorId,
            approverName: typeof cfg.approverName === "string" ? cfg.approverName : "Approver",
            status: "pending",
            priority: "medium",
            comments: typeof cfg.message === "string" ? cfg.message : null,
          });
        }
        current = await this.recordStep(current, step, actorId);
        const updated = await this.deps.runs.update(current.id, { status: "waiting_approval" });
        if (updated) current = updated;
        await this.notify(current, `Approval required: ${step.name}`, cfgMessage(step.config), actorId);
        return current;
      }

      current = await this.recordStep(current, step, actorId);

      if (step.actionType === "notification") {
        await this.notify(current, step.name, cfgMessage(step.config), actorId);
      }

      const next = await this.pickNextStep(current, step, payload);
      if (!next) return this.finish(current, "completed", actorId);

      const moved = await this.deps.runs.update(current.id, { currentStepId: next.id });
      if (!moved) return this.fail(current, actorId, "Failed to advance step");
      current = moved;
    }

    return this.fail(current, actorId, "Workflow exceeded maximum step count");
  }

  private async resumeAfterApproval(run: RunRow, actorId: string): Promise<RunRow> {
    const step = run.currentStepId ? await this.deps.steps.findById(run.currentStepId) : null;
    if (!step) return this.finish(run, "completed", actorId);

    const next = await this.pickNextStep(run, step, {});
    if (!next) return this.finish(run, "completed", actorId);

    const moved = await this.deps.runs.update(run.id, { currentStepId: next.id, status: "running" });
    if (!moved) return run;
    return this.dispatch(moved, {}, actorId);
  }

  private async firstActiveStep(workflowId: string): Promise<StepRow | null> {
    const steps = await this.deps.steps.findByWorkflowId(workflowId);
    const active = steps.filter((s) => s.isActive !== false).sort((a, b) => a.stepOrder - b.stepOrder);
    return active[0] ?? null;
  }

  private async pickNextStep(run: RunRow, fromStep: StepRow, payload: Record<string, unknown>): Promise<StepRow | null> {
    const transitions = await this.deps.transitions.findTransitionsFromStep(run.workflowId, fromStep.id);
    for (const transition of transitions) {
      if (!transition.toStepId) continue;
      if (!evaluateCondition(transition.condition, payload)) continue;
      const step = await this.deps.steps.findById(transition.toStepId);
      if (step && step.isActive !== false) return step;
    }
    return null;
  }

  private async recordStep(run: RunRow, step: StepRow, actorId: string): Promise<RunRow> {
    const history = Array.isArray(run.stepHistory) ? [...(run.stepHistory as Array<Record<string, unknown>>)] : [];
    history.push({ stepId: step.id, name: step.name, at: new Date().toISOString(), actorId });
    const updated = await this.deps.runs.update(run.id, { stepHistory: history });
    return updated ?? run;
  }

  private async finish(run: RunRow, status: "completed" | "cancelled" | "failed", actorId: string): Promise<RunRow> {
    const updated = await this.deps.runs.update(run.id, {
      status,
      completedAt: new Date(),
      updatedAt: new Date(),
    });
    const result = updated ?? run;
    await this.notify(result, status === "completed" ? "Workflow completed" : status === "cancelled" ? "Workflow cancelled" : "Workflow failed", undefined, actorId);
    return result;
  }

  private async fail(run: RunRow, actorId: string, reason: string): Promise<RunRow> {
    const updated = await this.deps.runs.update(run.id, {
      status: "failed",
      completedAt: new Date(),
      updatedAt: new Date(),
    });
    const result = updated ?? run;
    await this.notify(result, "Workflow failed", reason, actorId);
    return result;
  }

  private async notify(run: RunRow, title: string, message: string | undefined, actorId: string) {
    const targetId = run.createdBy ?? actorId;
    if (!targetId) return;
    await this.deps.notifications.create({
      companyId: run.companyId,
      userId: targetId,
      type: "workflow",
      title,
      message,
      link: `/workflow-runs/${run.id}`,
      metadata: { runId: run.id, workflowId: run.workflowId },
    });
  }
}

function parseConfig(config: string | null): Record<string, unknown> {
  if (!config) return {};
  try {
    const parsed = JSON.parse(config);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function cfgMessage(config: string | null): string | undefined {
  const cfg = parseConfig(config);
  return typeof cfg.message === "string" ? cfg.message : undefined;
}

export function evaluateCondition(condition: string | null, payload: Record<string, unknown>): boolean {
  if (!condition) return true;
  let parsed: unknown;
  try {
    parsed = JSON.parse(condition);
  } catch {
    return false;
  }
  return matchNode(parsed, payload);
}

function matchNode(node: unknown, ctx: Record<string, unknown>): boolean {
  if (!node || typeof node !== "object") return false;
  const n = node as Record<string, unknown>;

  if (Array.isArray(n.and) && n.and.length > 0) return n.and.every((c) => matchNode(c, ctx));
  if (Array.isArray(n.or) && n.or.length > 0) return n.or.some((c) => matchNode(c, ctx));
  if ("not" in n) return !matchNode(n.not, ctx);

  const path = typeof n.path === "string" ? n.path : n.field;
  if (typeof path !== "string") return false;
  const actual = resolvePath(ctx, path);
  const op = typeof n.op === "string" ? n.op : "eq";

  switch (op) {
    case "eq":
      return actual === n.value;
    case "ne":
      return actual !== n.value;
    case "gt": {
      const cmp = compareValues(actual, n.value);
      return cmp !== null && cmp > 0;
    }
    case "gte": {
      const cmp = compareValues(actual, n.value);
      return cmp !== null && cmp >= 0;
    }
    case "lt": {
      const cmp = compareValues(actual, n.value);
      return cmp !== null && cmp < 0;
    }
    case "lte": {
      const cmp = compareValues(actual, n.value);
      return cmp !== null && cmp <= 0;
    }
    case "in":
      return Array.isArray(n.value) && n.value.includes(actual);
    case "not_in":
      return Array.isArray(n.value) && !n.value.includes(actual);
    case "contains":
      return typeof actual === "string" && actual.includes(String(n.value));
    case "exists":
      return actual !== undefined && actual !== null;
    default:
      return false;
  }
}

function resolvePath(ctx: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc == null) return undefined;
    if (typeof acc === "object") return (acc as Record<string, unknown>)[key];
    return undefined;
  }, ctx);
}

function compareValues(actual: unknown, value: unknown): number | null {
  const isDecimalString = (v: unknown): v is string =>
    typeof v === "string" && /^-?\d+(\.\d+)?$/.test(v);
  if (isDecimalString(actual) && isDecimalString(value)) {
    if (ltDecimal(actual, value)) return -1;
    if (gtDecimal(actual, value)) return 1;
    return 0;
  }
  const a = Number(actual);
  const b = Number(value);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return a < b ? -1 : a > b ? 1 : 0;
}
