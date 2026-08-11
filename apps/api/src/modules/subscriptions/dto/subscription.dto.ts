import { z } from "zod";

export const CreateSubscriptionDto = z.object({
  planId: z.string().optional(),
  status: z.string().optional(),
  startDate: z.string().optional(),
  renewDate: z.string().optional(),
  cancelDate: z.string().optional(),
});
export type CreateSubscriptionDtoType = z.infer<typeof CreateSubscriptionDto>;

export const UpdateSubscriptionDto = CreateSubscriptionDto.partial();
export type UpdateSubscriptionDtoType = z.infer<typeof UpdateSubscriptionDto>;
