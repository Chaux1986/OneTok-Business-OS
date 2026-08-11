import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateSalesPerformanceDto = z.object({
  userId: z.string().uuid(),
  periodStart: z.string().min(1, "Period start is required"),
  periodEnd: z.string().min(1, "Period end is required"),
  totalRevenue: moneyStringSchema.default("0"),
  totalOrders: z.string().default("0"),
  totalQuotes: z.string().default("0"),
  convertedQuotes: z.string().default("0"),
  newCustomers: z.string().default("0"),
  avgOrderValue: moneyStringSchema.default("0"),
});
export type CreateSalesPerformanceDtoType = z.infer<typeof CreateSalesPerformanceDto>;
