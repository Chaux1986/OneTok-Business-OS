import { z } from "zod";

export const CreateSubscriptionPlanDto = z.object({
  name: z.string().min(1),
  code: z.string().min(1),
  description: z.string().optional(),
  price: z.string().optional(),
  currency: z.string().optional(),
  billingCycle: z.string().optional(),
  features: z.string().optional(),
  isActive: z.boolean().optional(),
});
export type CreateSubscriptionPlanDtoType = z.infer<typeof CreateSubscriptionPlanDto>;

export const UpdateSubscriptionPlanDto = CreateSubscriptionPlanDto.partial();
export type UpdateSubscriptionPlanDtoType = z.infer<typeof UpdateSubscriptionPlanDto>;
