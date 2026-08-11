import { z } from "zod";

export const CreateApprovalWorkflowDto = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  documentType: z.string().min(1),
  conditionField: z.string().optional(),
  conditionOperator: z.string().optional(),
  conditionValue: z.string().optional(),
  steps: z.array(
    z.object({
      stepOrder: z.number().int().positive(),
      approverType: z.string().min(1),
      approverId: z.string().uuid(),
    }),
  ).min(1, "At least 1 step required"),
});
export type CreateApprovalWorkflowDtoType = z.infer<typeof CreateApprovalWorkflowDto>;

export const UpdateApprovalWorkflowDto = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional().nullable(),
  documentType: z.string().min(1).optional(),
  conditionField: z.string().optional().nullable(),
  conditionOperator: z.string().optional().nullable(),
  conditionValue: z.string().optional().nullable(),
}).strict();
export type UpdateApprovalWorkflowDtoType = z.infer<typeof UpdateApprovalWorkflowDto>;

export const SubmitForApprovalDto = z.object({
  documentType: z.string().min(1),
  documentId: z.string().uuid(),
}).strict();
export type SubmitForApprovalDtoType = z.infer<typeof SubmitForApprovalDto>;

export const ApproveRejectDto = z.object({
  action: z.enum(["approved", "rejected"]),
  comment: z.string().optional(),
});
export type ApproveRejectDtoType = z.infer<typeof ApproveRejectDto>;
