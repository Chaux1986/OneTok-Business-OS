import { z } from "zod";
import { moneyStringSchema, percentStringSchema } from "../../../lib/zod-money.js";

const PurchaseOrderLineDto = z.object({
  productId: z.string().uuid(),
  description: z.string().optional(),
  quantity: z.number().int().min(1).default(1),
  unitPrice: moneyStringSchema.default("0"),
  taxRate: percentStringSchema.default("10"),
});

export const CreatePurchaseOrderDto = z.object({
  supplierId: z.string().uuid(),
  date: z.string(),
  currency: z.string().default("PGK"),
  description: z.string().optional(),
  reference: z.string().optional(),
  lines: z.array(PurchaseOrderLineDto).min(1),
});
export type CreatePurchaseOrderDtoType = z.infer<typeof CreatePurchaseOrderDto>;
