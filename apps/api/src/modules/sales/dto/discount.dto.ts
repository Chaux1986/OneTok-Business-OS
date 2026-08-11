import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateDiscountDto = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  discountType: z.string().default("percentage"),
  value: moneyStringSchema.default("0"),
  appliesTo: z.string().default("all"),
  customerGroupId: z.string().uuid().optional().nullable(),
  productId: z.string().uuid().optional().nullable(),
  minQuantity: moneyStringSchema.optional(),
  maxDiscount: moneyStringSchema.optional(),
  isActive: z.boolean().default(true),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  priority: z.string().default("0"),
});
export type CreateDiscountDtoType = z.infer<typeof CreateDiscountDto>;
