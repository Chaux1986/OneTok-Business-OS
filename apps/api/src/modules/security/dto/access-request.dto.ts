import { z } from "zod";

export const CreateAccessRequestDto = z.object({
  requesterName: z.string().min(1),
  resource: z.string().optional(),
  reason: z.string().optional(),
  status: z.string().optional(),
});
export type CreateAccessRequestDtoType = z.infer<typeof CreateAccessRequestDto>;
export const UpdateAccessRequestDto = CreateAccessRequestDto.partial();
export type UpdateAccessRequestDtoType = z.infer<typeof UpdateAccessRequestDto>;
