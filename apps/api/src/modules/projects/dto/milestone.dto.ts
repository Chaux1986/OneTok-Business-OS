import { z } from "zod";

export const CreateMilestoneDto = z.object({
  projectId: z.string().uuid(),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  dueDate: z.string().optional(),
  status: z.enum(["pending", "in_progress", "completed"]).optional(),
  progress: z.coerce.number().int().min(0).max(100).optional(),
  notes: z.string().optional(),
});

export const UpdateMilestoneDto = CreateMilestoneDto.partial().omit({ projectId: true });

export type CreateMilestoneDtoType = z.infer<typeof CreateMilestoneDto>;
export type UpdateMilestoneDtoType = z.infer<typeof UpdateMilestoneDto>;
