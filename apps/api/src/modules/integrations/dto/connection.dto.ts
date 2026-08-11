import { z } from "zod";

export const CreateIntegrationDto = z.object({
  providerId: z.string().optional(),
  name: z.string().min(1),
  status: z.string().optional(),
  lastSyncedAt: z.string().optional(),
});
export type CreateIntegrationDtoType = z.infer<typeof CreateIntegrationDto>;

export const UpdateIntegrationDto = CreateIntegrationDto.partial();
export type UpdateIntegrationDtoType = z.infer<typeof UpdateIntegrationDto>;
