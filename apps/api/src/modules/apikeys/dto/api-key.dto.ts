import { z } from "zod";

export const CreateApiKeyDto = z.object({
  name: z.string().trim().min(1).max(255),
  expiresAt: z.string().datetime().optional(),
  permissions: z.array(z.string()).optional(),
});
export type CreateApiKeyDtoType = z.infer<typeof CreateApiKeyDto>;

export const UpdateApiKeyDto = z.object({
  name: z.string().trim().min(1).max(255).optional(),
  isActive: z.boolean().optional(),
  permissions: z.array(z.string()).optional(),
});
export type UpdateApiKeyDtoType = z.infer<typeof UpdateApiKeyDto>;
