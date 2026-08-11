import { z } from "zod";
import { moneyStringSchema, percentStringSchema } from "../../../lib/zod-money.js";

export const CreateDebitNoteDto = z.object({
  customerId: z.string().uuid(),
  date: z.string().min(1, "Date is required"),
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
export type CreateDebitNoteDtoType = z.infer<typeof CreateDebitNoteDto>;

export const UpdateDebitNoteDto = z.object({
  date: z.string().optional(),
  reason: z.string().optional().nullable(),
}).strict();
export type UpdateDebitNoteDtoType = z.infer<typeof UpdateDebitNoteDto>;
