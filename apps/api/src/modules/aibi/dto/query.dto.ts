import { z } from "zod";

export const CreateQueryDto = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  queryText: z.string().optional(),
  dataSource: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const UpdateQueryDto = CreateQueryDto.partial();

export type CreateQueryDtoType = z.infer<typeof CreateQueryDto>;
export type UpdateQueryDtoType = z.infer<typeof UpdateQueryDto>;
