import { z } from "zod";
import { moneyStringSchema, percentStringSchema } from "../../../lib/zod-money.js";

export const CreateVendorCreditDto = z.object({
  supplierId: z.string().uuid(),
  billId: z.string().uuid().optional(),
  date: z.string(),
  reason: z.string().optional(),
  lines: z.array(
    z.object({
      description: z.string().min(1),
      quantity: moneyStringSchema.default("1"),
      unitPrice: moneyStringSchema.default("0"),
      taxRate: percentStringSchema.default("10"),
    }),
  ).min(1, "At least 1 line required"),
});
export type CreateVendorCreditDtoType = z.infer<typeof CreateVendorCreditDto>;

export const UpdateVendorCreditDto = z.object({
  date: z.string().optional(),
  reason: z.string().optional(),
}).strict();
export type UpdateVendorCreditDtoType = z.infer<typeof UpdateVendorCreditDto>;
