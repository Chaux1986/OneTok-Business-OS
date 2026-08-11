import { z } from "zod";

export const CreateRiskDto = z.object({
  projectId: z.string().uuid(),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  impact: z.enum(["low", "medium", "high", "critical"]).optional(),
  probability: z.enum(["low", "medium", "high"]).optional(),
  status: z.enum(["open", "mitigated", "closed"]).optional(),
  mitigationPlan: z.string().optional(),
  contingencyPlan: z.string().optional(),
  owner: z.string().max(255).optional(),
  dueDate: z.string().optional(),
});

export const UpdateRiskDto = CreateRiskDto.partial().omit({ projectId: true });

export type CreateRiskDtoType = z.infer<typeof CreateRiskDto>;
export type UpdateRiskDtoType = z.infer<typeof UpdateRiskDto>;
