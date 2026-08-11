import { z } from "zod";

export const CreateSystemSettingDto = z.object({
  key: z.string().min(1),
  value: z.string().optional(),
  description: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const UpdateSystemSettingDto = CreateSystemSettingDto.partial();

export type CreateSystemSettingDtoType = z.infer<typeof CreateSystemSettingDto>;
export type UpdateSystemSettingDtoType = z.infer<typeof UpdateSystemSettingDto>;
