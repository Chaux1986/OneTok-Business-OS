import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateCustomerPriceDto = z.object({
  customerId: z.string().uuid(),
  productId: z.string().uuid(),
  unitPrice: moneyStringSchema.default("0"),
  currency: z.string().default("PGK"),
  minQuantity: moneyStringSchema.default("1"),
});
export type CreateCustomerPriceDtoType = z.infer<typeof CreateCustomerPriceDto>;
