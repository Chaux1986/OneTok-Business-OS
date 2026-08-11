import { z } from "zod";

export const CreateWorkflowTriggerDto = z.object({
  eventType: z.string().min(1).max(50),
  workflowId: z.string().uuid().optional(),
  config: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const UpdateWorkflowTriggerDto = CreateWorkflowTriggerDto.partial();

export type CreateWorkflowTriggerDtoType = z.infer<typeof CreateWorkflowTriggerDto>;
export type UpdateWorkflowTriggerDtoType = z.infer<typeof UpdateWorkflowTriggerDto>;
