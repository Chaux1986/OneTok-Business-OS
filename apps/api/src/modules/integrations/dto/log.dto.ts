import { z } from "zod";

export const CreateIntegrationLogDto = z.object({
  integrationId: z.string().optional(),
  direction: z.string().optional(),
  status: z.string().optional(),
  message: z.string().optional(),
  ranAt: z.string().optional(),
});
export type CreateIntegrationLogDtoType = z.infer<typeof CreateIntegrationLogDto>;

export const UpdateIntegrationLogDto = CreateIntegrationLogDto.partial();
export type UpdateIntegrationLogDtoType = z.infer<typeof UpdateIntegrationLogDto>;
