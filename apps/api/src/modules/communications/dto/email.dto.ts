import { z } from "zod";

export const CreateEmailDto = z.object({
  toAddress: z.string().min(1),
  fromAddress: z.string().optional(),
  subject: z.string().optional(),
  body: z.string().optional(),
  status: z.string().optional(),
});
export type CreateEmailDtoType = z.infer<typeof CreateEmailDto>;
export const UpdateEmailDto = CreateEmailDto.partial();
export type UpdateEmailDtoType = z.infer<typeof UpdateEmailDto>;
