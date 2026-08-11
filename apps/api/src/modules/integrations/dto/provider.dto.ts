import { z } from "zod";

export const CreateIntegrationProviderDto = z.object({
  name: z.string().min(1),
  type: z.string().optional(),
  description: z.string().optional(),
  isActive: z.boolean().optional(),
});
export type CreateIntegrationProviderDtoType = z.infer<typeof CreateIntegrationProviderDto>;

export const UpdateIntegrationProviderDto = CreateIntegrationProviderDto.partial();
export type UpdateIntegrationProviderDtoType = z.infer<typeof UpdateIntegrationProviderDto>;
