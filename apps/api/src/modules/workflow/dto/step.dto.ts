import { z } from "zod";

export const CreateWorkflowStepDto = z.object({
  workflowId: z.string().uuid(),
  name: z.string().min(1).max(255),
  stepOrder: z.coerce.number().optional(),
  actionType: z.string().max(50).optional(),
  config: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const UpdateWorkflowStepDto = CreateWorkflowStepDto.partial();

export type CreateWorkflowStepDtoType = z.infer<typeof CreateWorkflowStepDto>;
export type UpdateWorkflowStepDtoType = z.infer<typeof UpdateWorkflowStepDto>;
