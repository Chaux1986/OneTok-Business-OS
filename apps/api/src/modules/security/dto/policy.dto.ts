import { z } from "zod";

export const CreateSecurityPolicyDto = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  category: z.string().optional(),
  policyText: z.string().optional(),
  isActive: z.boolean().optional(),
});
export type CreateSecurityPolicyDtoType = z.infer<typeof CreateSecurityPolicyDto>;
export const UpdateSecurityPolicyDto = CreateSecurityPolicyDto.partial();
export type UpdateSecurityPolicyDtoType = z.infer<typeof UpdateSecurityPolicyDto>;
