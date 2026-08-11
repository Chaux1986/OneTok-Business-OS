import { z } from "zod";
import { moneyStringSchema, rateStringSchema } from "../../../lib/zod-money.js";

export const CreateLoanDto = z.object({
  employeeId: z.string().uuid(),
  loanType: z.enum(["personal", "emergency", "education", "housing", "vehicle", "other"]).default("personal"),
  principalAmount: moneyStringSchema.default("0"),
  interestRate: rateStringSchema.optional(),
  installmentAmount: moneyStringSchema.default("0"),
  totalInstallments: z.string().default("1"),
  startDate: z.string().min(1),
  endDate: z.string().optional(),
  notes: z.string().optional(),
});
export type CreateLoanDtoType = z.infer<typeof CreateLoanDto>;
