# Workflow Engine

Covers `apps/api/src/modules/workflow` (workflow definitions, steps, transitions, approvals, and run execution).

## Core model

- **Workflow**: company-scoped definition with `name`, optional `entityType`, optional `triggerEvent`, and `isActive`.
- **Steps**: ordered workflow nodes (`stepOrder`) with `actionType` (e.g. approval/notification/task) and JSON `config`.
- **Transitions**: edges from one step to another with optional JSON `condition` evaluated against payload.
- **Runs**: execution records for a workflow + entity (`entityType`/`entityId`) with `status` (`running`, `waiting_approval`, `completed`, `cancelled`, `failed`), `currentStepId`, and `stepHistory`.
- **Approvals**: pending/decided approval requests linked to a run/entity.

## Execution behavior

`WorkflowEngineService` (`services/workflow-engine.service.ts`) executes workflows:

- **Start** (`internal/service API`): validates workflow exists, belongs to company, and is active; reuses an existing active run for the same workflow/entity; creates a run at the first active step and dispatches it.
- **Publish event** (`publish`): finds active workflows matching a trigger event and starts them for the target entity.
- **Dispatch loop**: advances through steps with a max-hop guard (`MAX_HOPS`) to prevent infinite cycles. Records step history for each visited step.
- **Approval steps**: creates a pending approval if none exists, moves run to `waiting_approval`, notifies the actor/owner, and pauses.
- **Notification steps**: sends workflow notifications and continues.
- **Transition selection**: evaluates transition conditions against payload and follows the first valid active target step; completes when no next step matches.
- **Advance/Cancel**: running runs can be advanced manually; active runs can be cancelled.

## Approval decisions

`POST /api/workflow-approvals/:id/decide` (permission-gated) records the decision:

- Only pending approvals can be decided.
- Rejected approvals cancel the associated active run.
- Approved approvals resume the run from the approval step and continue dispatch.
- Decision metadata (`decidedBy`, `decidedAt`, comments/status) is persisted.

## Condition evaluation

`evaluateCondition` supports JSON condition objects (or JSON strings) matched against payload values:

- Operators: `eq` (default), `ne`, `gt`, `gte`, `lt`, `lte`, `in`, `exists`
- Dotted field paths (e.g. `customer.type`) are resolved from payload.
- Missing/invalid conditions fail closed (`false`) except explicit `exists: false`.

## Tenant isolation & permissions

- All run/approval/workflow access is company-scoped.
- Routes require authentication.
- Mutating workflow run actions require workflow execution permissions; approval decisions require approval permission.
- Workflow notifications are written with run metadata/link for traceability.

## Tests

- `apps/api/src/__tests__/workflow-engine.test.ts`
- `apps/api/src/__tests__/scoping.workflow.test.ts`