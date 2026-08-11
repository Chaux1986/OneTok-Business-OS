import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateBankStatementDto = z.object({
  bankAccountId: z.string().uuid(),
  statementDate: z.string().min(1, "Statement date is required"),
  endingBalance: moneyStringSchema.default("0"),
  totalDeposits: moneyStringSchema.default("0"),
  totalWithdrawals: moneyStringSchema.default("0"),
});
export type CreateBankStatementDtoType = z.infer<typeof CreateBankStatementDto>;

export const UpdateBankStatementDto = z.object({
  statementDate: z.string().optional(),
  endingBalance: moneyStringSchema.optional(),
  totalDeposits: moneyStringSchema.optional(),
  totalWithdrawals: moneyStringSchema.optional(),
  fileName: z.string().optional().nullable(),
  status: z.string().optional(),
}).strict();
export type UpdateBankStatementDtoType = z.infer<typeof UpdateBankStatementDto>;

const BankStatementLineSchema = z.object({
  date: z.string().min(1, "Date is required"),
  description: z.string().optional(),
  reference: z.string().optional(),
  debitAmount: moneyStringSchema.default("0"),
  creditAmount: moneyStringSchema.default("0"),
});
export type BankStatementLineDtoType = z.infer<typeof BankStatementLineSchema>;

export const CreateBankStatementLineDto = BankStatementLineSchema;
export type CreateBankStatementLineDtoType = z.infer<typeof CreateBankStatementLineDto>;

export const ImportBankStatementLinesDto = z.array(BankStatementLineSchema).min(1);
export type ImportBankStatementLinesDtoType = z.infer<typeof ImportBankStatementLinesDto>;
