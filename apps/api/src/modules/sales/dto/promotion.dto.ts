import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreatePromotionDto = z.object({
  code: z.string().min(1).max(50),
  name: z.string().min(1),
  description: z.string().optional(),
  type: z.string().default("percentage"),
  value: moneyStringSchema.default("0"),
  minOrderAmount: moneyStringSchema.optional(),
  maxDiscount: moneyStringSchema.optional(),
  appliesTo: z.string().default("all"),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  usageLimit: z.string().optional(),
  isActive: z.boolean().default(true),
});
export type CreatePromotionDtoType = z.infer<typeof CreatePromotionDto>;
