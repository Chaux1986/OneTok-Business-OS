import { z } from "zod";

export const CreateUserActivityDto = z.object({
  username: z.string().optional(),
  action: z.string().min(1),
  entityType: z.string().optional(),
  entityId: z.string().optional(),
  details: z.string().optional(),
});

export const UpdateUserActivityDto = CreateUserActivityDto.partial();

export type CreateUserActivityDtoType = z.infer<typeof CreateUserActivityDto>;
export type UpdateUserActivityDtoType = z.infer<typeof UpdateUserActivityDto>;
