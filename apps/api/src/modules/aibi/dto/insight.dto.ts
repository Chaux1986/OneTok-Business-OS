import { z } from "zod";

export const CreateInsightDto = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  insightType: z.string().optional(),
  data: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const UpdateInsightDto = CreateInsightDto.partial();

export type CreateInsightDtoType = z.infer<typeof CreateInsightDto>;
export type UpdateInsightDtoType = z.infer<typeof UpdateInsightDto>;
