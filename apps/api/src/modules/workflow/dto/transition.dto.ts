import { z } from "zod";

export const CreateWorkflowTransitionDto = z.object({
  workflowId: z.string().uuid(),
  fromStepId: z.string().uuid().optional(),
  toStepId: z.string().uuid().optional(),
  condition: z.string().optional(),
});

export const UpdateWorkflowTransitionDto = CreateWorkflowTransitionDto.partial();

export type CreateWorkflowTransitionDtoType = z.infer<typeof CreateWorkflowTransitionDto>;
export type UpdateWorkflowTransitionDtoType = z.infer<typeof UpdateWorkflowTransitionDto>;
