import { z } from "zod";

export const CreateIntegrationCredentialDto = z.object({
  integrationId: z.string().optional(),
  name: z.string().min(1),
  credentialValue: z.string().optional(),
  isActive: z.boolean().optional(),
});
export type CreateIntegrationCredentialDtoType = z.infer<typeof CreateIntegrationCredentialDto>;

export const UpdateIntegrationCredentialDto = CreateIntegrationCredentialDto.partial();
export type UpdateIntegrationCredentialDtoType = z.infer<typeof UpdateIntegrationCredentialDto>;
