import { z } from "zod";

export const CreateDataSourceDto = z.object({
  name: z.string().min(1),
  type: z.string().optional(),
  connectionConfig: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const UpdateDataSourceDto = CreateDataSourceDto.partial();

export type CreateDataSourceDtoType = z.infer<typeof CreateDataSourceDto>;
export type UpdateDataSourceDtoType = z.infer<typeof UpdateDataSourceDto>;
