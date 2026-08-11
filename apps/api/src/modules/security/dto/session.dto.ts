import { z } from "zod";

export const CreateLoginSessionDto = z.object({
  username: z.string().optional(),
  ipAddress: z.string().optional(),
  userAgent: z.string().optional(),
  status: z.string().optional(),
});
export type CreateLoginSessionDtoType = z.infer<typeof CreateLoginSessionDto>;
export const UpdateLoginSessionDto = CreateLoginSessionDto.partial();
export type UpdateLoginSessionDtoType = z.infer<typeof UpdateLoginSessionDto>;
