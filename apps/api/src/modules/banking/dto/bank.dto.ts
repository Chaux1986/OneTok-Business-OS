import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateBankAccountDto = z.object({
  code: z.string().min(1).max(20),
  name: z.string().min(1).max(255),
  bankName: z.string().min(1).max(255),
  accountNumber: z.string().max(100).optional(),
  bsb: z.string().max(20).optional(),
  swift: z.string().max(20).optional(),
  currency: z.string().length(3).default("PGK"),
  openingBalance: moneyStringSchema.default("0"),
  notes: z.string().optional(),
});
export type CreateBankAccountDtoType = z.infer<typeof CreateBankAccountDto>;

export const UpdateBankAccountDto = z.object({
  code: z.string().min(1).max(20).optional(),
  name: z.string().min(1).max(255).optional(),
  bankName: z.string().min(1).max(255).optional(),
  accountNumber: z.string().max(100).optional().nullable(),
  bsb: z.string().max(20).optional().nullable(),
  swift: z.string().max(20).optional().nullable(),
  currency: z.string().length(3).optional(),
  openingBalance: moneyStringSchema.optional(),
  notes: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
  isDefault: z.boolean().optional(),
}).strict();
export type UpdateBankAccountDtoType = z.infer<typeof UpdateBankAccountDto>;

export const CreateBankTransactionDto = z.object({
  bankAccountId: z.string().uuid(),
  date: z.string(),
  type: z.enum(["deposit", "withdrawal", "transfer", "fee", "interest"]),
  description: z.string().optional(),
  payee: z.string().optional(),
  reference: z.string().optional(),
  amount: moneyStringSchema,
});
export type CreateBankTransactionDtoType = z.infer<typeof CreateBankTransactionDto>;
