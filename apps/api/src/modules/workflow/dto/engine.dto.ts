import { z } from "zod";

export const RunWorkflowDto = z.object({
  entityType: z.string().min(1).max(50),
  entityId: z.string().uuid(),
  payload: z.record(z.string(), z.unknown()).optional(),
});

export const AdvanceRunDto = z.object({
  payload: z.record(z.string(), z.unknown()).optional(),
});

export const CancelRunDto = z.object({
  reason: z.string().max(500).optional(),
});

export const DecideApprovalDto = z.object({
  decision: z.enum(["approved", "rejected"]),
  comments: z.string().max(2000).optional(),
});

export type RunWorkflowDtoType = z.infer<typeof RunWorkflowDto>;
export type AdvanceRunDtoType = z.infer<typeof AdvanceRunDto>;
export type CancelRunDtoType = z.infer<typeof CancelRunDto>;
export type DecideApprovalDtoType = z.infer<typeof DecideApprovalDto>;
