import { z } from "zod";
import { moneyStringSchema, percentStringSchema } from "../../../lib/zod-money.js";


export const CreateBillDto = z.object({
  supplierId: z.string().uuid(),
  date: z.string().min(1, "Date is required"),
  dueDate: z.string().min(1, "Due date is required"),
  currency: z.string().default("PGK"),
  supplierReference: z.string().max(255).optional(),
  description: z.string().optional(),
  lines: z.array(
    z.object({
      description: z.string().min(1),
      quantity: moneyStringSchema.default("1"),
      unitPrice: moneyStringSchema.default("0"),
      discount: moneyStringSchema.default("0"),
      taxRate: percentStringSchema.default("10"),
    }),
  ).min(1, "At least 1 line required"),
});


export type CreateBillDtoType = z.infer<typeof CreateBillDto>;


export const CreateSupplierPaymentDto = z.object({
  supplierId: z.string().uuid(),
  billId: z.string().uuid().optional(),
  date: z.string().min(1, "Date is required"),
  amount: moneyStringSchema,
  paymentMethod: z.string().default("bank_transfer"),
  reference: z.string().max(255).optional(),
  notes: z.string().optional(),
});
