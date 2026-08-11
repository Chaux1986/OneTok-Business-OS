import { z } from "zod";

export const CreateWorkflowApprovalDto = z.object({
  entityType: z.string().max(50).optional(),
  entityId: z.string().uuid().optional(),
  requestedBy: z.string().max(255).optional(),
  approverName: z.string().max(255).optional(),
  status: z.string().max(20).optional(),
  priority: z.string().max(10).optional(),
  dueDate: z.coerce.date().optional(),
  comments: z.string().optional(),
});

export const UpdateWorkflowApprovalDto = CreateWorkflowApprovalDto.partial();

export type CreateWorkflowApprovalDtoType = z.infer<typeof CreateWorkflowApprovalDto>;
export type UpdateWorkflowApprovalDtoType = z.infer<typeof UpdateWorkflowApprovalDto>;
