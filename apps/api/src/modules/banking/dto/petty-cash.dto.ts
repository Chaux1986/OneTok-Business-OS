import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreatePettyCashFundDto = z.object({
  name: z.string().min(1).max(255),
  custodian: z.string().min(1).max(255),
  openingBalance: moneyStringSchema.default("0"),
  currency: z.string().length(3).default("PGK"),
  notes: z.string().optional(),
});
export type CreatePettyCashFundDtoType = z.infer<typeof CreatePettyCashFundDto>;

export const UpdatePettyCashFundDto = z.object({
  name: z.string().min(1).max(255).optional(),
  custodian: z.string().min(1).max(255).optional(),
  openingBalance: moneyStringSchema.optional(),
  currency: z.string().length(3).optional(),
  notes: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
}).strict();
export type UpdatePettyCashFundDtoType = z.infer<typeof UpdatePettyCashFundDto>;

export const CreatePettyCashTransactionDto = z.object({
  fundId: z.string().uuid(),
  date: z.string(),
  type: z.enum(["top_up", "withdrawal", "reimbursement"]),
  description: z.string().optional(),
  category: z.string().optional(),
  amount: moneyStringSchema,
  receiptReference: z.string().optional(),
});
export type CreatePettyCashTransactionDtoType = z.infer<typeof CreatePettyCashTransactionDto>;
