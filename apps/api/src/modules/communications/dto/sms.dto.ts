import { z } from "zod";

export const CreateSmsDto = z.object({
  phoneNumber: z.string().min(1),
  message: z.string().optional(),
  status: z.string().optional(),
});
export type CreateSmsDtoType = z.infer<typeof CreateSmsDto>;
export const UpdateSmsDto = CreateSmsDto.partial();
export type UpdateSmsDtoType = z.infer<typeof UpdateSmsDto>;
