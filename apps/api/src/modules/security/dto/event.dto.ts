import { z } from "zod";

export const CreateSecurityEventDto = z.object({
  eventType: z.string().min(1),
  severity: z.string().optional(),
  source: z.string().optional(),
  details: z.string().optional(),
  occurredAt: z.string().optional(),
});
export type CreateSecurityEventDtoType = z.infer<typeof CreateSecurityEventDto>;
export const UpdateSecurityEventDto = CreateSecurityEventDto.partial();
export type UpdateSecurityEventDtoType = z.infer<typeof UpdateSecurityEventDto>;
