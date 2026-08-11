import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateDealDto = z.object({
  accountId: z.string().uuid().or(z.literal("")).optional(),
  name: z.string().min(1).max(255),
  stage: z.string().max(50).optional(),
  amount: moneyStringSchema.optional(),
  currency: z.string().length(3).optional(),
  probability: z.coerce.number().int().min(0).max(100).optional(),
  expectedCloseDate: z.string().optional(),
  assignedTo: z.string().max(255).optional(),
  description: z.string().optional(),
});

export const UpdateDealDto = CreateDealDto.partial();

export type CreateDealDtoType = z.infer<typeof CreateDealDto>;
export type UpdateDealDtoType = z.infer<typeof UpdateDealDto>;
