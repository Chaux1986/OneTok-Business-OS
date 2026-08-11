import { z } from "zod";
import { moneyStringSchema, percentStringSchema } from "../../../lib/zod-money.js";

export const CreateDeductionDto = z.object({
  employeeId: z.string().uuid(),
  name: z.string().min(1).max(100),
  type: z.enum(["fixed", "percentage"]).default("fixed"),
  amount: moneyStringSchema.default("0"),
  rate: percentStringSchema.optional(),
  frequency: z.enum(["once", "weekly", "fortnightly", "monthly", "annually"]).default("monthly"),
  isMandatory: z.boolean().default(false),
  description: z.string().optional(),
});
export type CreateDeductionDtoType = z.infer<typeof CreateDeductionDto>;

export const CreateDeductionTypeDto = z.object({
  companyId: z.string().uuid(),
  name: z.string().min(1).max(100),
  category: z.string().min(1).max(30),
  isMandatory: z.boolean().default(false),
  isPercentage: z.boolean().default(false),
  defaultRate: z.string().optional(),
  description: z.string().optional(),
});
export type CreateDeductionTypeDtoType = z.infer<typeof CreateDeductionTypeDto>;
