import { z } from "zod";

export const CreateSecurityIncidentDto = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  severity: z.string().optional(),
  status: z.string().optional(),
  assignedTo: z.string().optional(),
});
export type CreateSecurityIncidentDtoType = z.infer<typeof CreateSecurityIncidentDto>;
export const UpdateSecurityIncidentDto = CreateSecurityIncidentDto.partial();
export type UpdateSecurityIncidentDtoType = z.infer<typeof UpdateSecurityIncidentDto>;
