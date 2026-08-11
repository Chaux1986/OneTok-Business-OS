import { z } from "zod";
import { moneyStringSchema, percentStringSchema } from "../../../lib/zod-money.js";

const SalesOrderLineDto = z.object({
  productId: z.string().uuid(),
  description: z.string().optional(),
  quantity: z.number().int().min(1).default(1),
  unitPrice: moneyStringSchema.default("0"),
  taxRate: percentStringSchema.default("10"),
});

export const CreateSalesOrderDto = z.object({
  customerId: z.string().uuid(),
  date: z.string().min(1, "Date is required"),
  currency: z.string().default("PGK"),
  description: z.string().optional(),
  reference: z.string().optional(),
  lines: z.array(SalesOrderLineDto).min(1),
});
export type CreateSalesOrderDtoType = z.infer<typeof CreateSalesOrderDto>;
