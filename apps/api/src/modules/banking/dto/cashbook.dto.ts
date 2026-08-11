import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateCashbookEntryDto = z.object({
  date: z.string(),
  type: z.enum(["receipt", "payment", "transfer"]),
  description: z.string().optional(),
  category: z.string().optional(),
  payee: z.string().optional(),
  amount: moneyStringSchema,
  paymentMethod: z.string().optional(),
  reference: z.string().optional(),
});
export type CreateCashbookEntryDtoType = z.infer<typeof CreateCashbookEntryDto>;

export const UpdateCashbookEntryDto = z.object({
  date: z.string().optional(),
  type: z.enum(["receipt", "payment", "transfer"]).optional(),
  description: z.string().optional().nullable(),
  category: z.string().optional().nullable(),
  payee: z.string().optional().nullable(),
  amount: moneyStringSchema.optional(),
  paymentMethod: z.string().optional().nullable(),
  reference: z.string().optional().nullable(),
}).strict();
export type UpdateCashbookEntryDtoType = z.infer<typeof UpdateCashbookEntryDto>;
