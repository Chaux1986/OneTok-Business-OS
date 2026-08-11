import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateSalesTargetDto = z.object({
  assignedTo: z.string().uuid().optional().nullable(),
  name: z.string().min(1),
  periodType: z.string().default("monthly"),
  periodStart: z.string().min(1, "Period start is required"),
  periodEnd: z.string().min(1, "Period end is required"),
  targetRevenue: moneyStringSchema.default("0"),
  targetOrders: z.string().default("0"),
  targetNewCustomers: z.string().default("0"),
  notes: z.string().optional(),
});
export type CreateSalesTargetDtoType = z.infer<typeof CreateSalesTargetDto>;

export const UpdateSalesTargetDto = z.object({
  actualRevenue: moneyStringSchema.optional(),
  actualOrders: z.string().optional(),
  actualNewCustomers: z.string().optional(),
  status: z.string().optional(),
  notes: z.string().optional(),
});
export type UpdateSalesTargetDtoType = z.infer<typeof UpdateSalesTargetDto>;
