import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateAnnualReturnDto = z.object({
  returnYear: z.string().min(4).max(4),
  returnType: z.enum(["annual_tax", "annual_financial", "annual_payroll"]).default("annual_tax"),
  totalRevenue: moneyStringSchema.optional(),
  totalExpenses: moneyStringSchema.optional(),
  taxableIncome: moneyStringSchema.optional(),
  taxLiability: moneyStringSchema.optional(),
  taxPaid: moneyStringSchema.optional(),
  filingDate: z.string().optional(),
  dueDate: z.string().optional(),
  notes: z.string().optional(),
});
export type CreateAnnualReturnDtoType = z.infer<typeof CreateAnnualReturnDto>;
