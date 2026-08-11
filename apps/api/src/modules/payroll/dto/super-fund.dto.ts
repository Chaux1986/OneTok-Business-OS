import { z } from "zod";
import { percentStringSchema } from "../../../lib/zod-money.js";

export const CreateSuperFundDto = z.object({
  code: z.string().min(1).max(20),
  name: z.string().min(1).max(100),
  defaultRate: percentStringSchema.default("6"),
  description: z.string().optional(),
});
export type CreateSuperFundDtoType = z.infer<typeof CreateSuperFundDto>;

export const AssignEmployeeSuperFundDto = z.object({
  employeeId: z.string().uuid(),
  superFundId: z.string().uuid(),
  membershipNumber: z.string().optional(),
  contributionRate: percentStringSchema.default("6"),
});
export type AssignEmployeeSuperFundDtoType = z.infer<typeof AssignEmployeeSuperFundDto>;
