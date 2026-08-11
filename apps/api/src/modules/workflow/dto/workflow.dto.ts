import { z } from "zod";

export const CreateWorkflowDto = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  entityType: z.string().max(50).optional(),
  triggerEvent: z.string().max(50).optional(),
  isActive: z.boolean().optional(),
});

export const UpdateWorkflowDto = CreateWorkflowDto.partial();

export type CreateWorkflowDtoType = z.infer<typeof CreateWorkflowDto>;
export type UpdateWorkflowDtoType = z.infer<typeof UpdateWorkflowDto>;
