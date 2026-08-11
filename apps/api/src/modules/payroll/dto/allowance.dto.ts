import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateAllowanceDto = z.object({
  employeeId: z.string().uuid(),
  name: z.string().min(1).max(100),
  type: z.enum(["fixed", "percentage"]).default("fixed"),
  amount: moneyStringSchema.default("0"),
  frequency: z.enum(["once", "weekly", "fortnightly", "monthly", "annually"]).default("monthly"),
  isTaxable: z.boolean().default(true),
  description: z.string().optional(),
});
export type CreateAllowanceDtoType = z.infer<typeof CreateAllowanceDto>;
