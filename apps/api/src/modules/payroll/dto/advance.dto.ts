import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateAdvanceDto = z.object({
  employeeId: z.string().uuid(),
  amount: moneyStringSchema.default("0"),
  requestDate: z.string().min(1),
  repaymentDate: z.string().optional(),
  repaymentInstallments: z.string().default("1"),
  reason: z.string().optional(),
});
export type CreateAdvanceDtoType = z.infer<typeof CreateAdvanceDto>;
