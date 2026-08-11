import { z } from "zod";

export const CreateSegmentDto = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  criteria: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const UpdateSegmentDto = CreateSegmentDto.partial();

export type CreateSegmentDtoType = z.infer<typeof CreateSegmentDto>;
export type UpdateSegmentDtoType = z.infer<typeof UpdateSegmentDto>;
