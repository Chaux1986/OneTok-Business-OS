import { z } from "zod";
import { rateStringSchema, moneyInputSchema } from "../../../lib/zod-money.js";

export const CreateTaxReturnDto = z.object({
  taxType: z.enum(["GST", "VAT", "WHT"]).default("GST"),
  period: z.string().min(1).max(10),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
});
export type CreateTaxReturnDtoType = z.infer<typeof CreateTaxReturnDto>;

export const CreateExchangeRateDto = z.object({
  fromCurrency: z.string().length(3),
  toCurrency: z.string().length(3),
  rate: rateStringSchema,
});
export type CreateExchangeRateDtoType = z.infer<typeof CreateExchangeRateDto>;

export const CalculateTaxReturnDto = z.object({
  totalSales: moneyInputSchema,
  totalPurchases: moneyInputSchema,
});
export type CalculateTaxReturnDtoType = z.infer<typeof CalculateTaxReturnDto>;

export const ConvertCurrencyDto = z.object({
  amount: moneyInputSchema,
  fromCurrency: z.string().length(3),
  toCurrency: z.string().length(3),
});
export type ConvertCurrencyDtoType = z.infer<typeof ConvertCurrencyDto>;

export const ConvertCurrencyQueryDto = z.object({
  amount: moneyInputSchema,
  from: z.string().length(3),
  to: z.string().length(3),
});
export type ConvertCurrencyQueryDtoType = z.infer<typeof ConvertCurrencyQueryDto>;

export const CreateLeaveRequestDto = z.object({
  employeeId: z.string().uuid(),
  leaveType: z.enum(["annual", "sick", "maternity", "paternity", "unpaid", "bereavement", "other"]),
  startDate: z.string(),
  endDate: z.string(),
  days: z.number().int().min(1),
  reason: z.string().optional(),
});
export type CreateLeaveRequestDtoType = z.infer<typeof CreateLeaveRequestDto>;

export const CreateWorkOrderDto = z.object({
  productName: z.string().min(1).max(255),
  description: z.string().optional(),
  quantityPlanned: z.number().int().min(1).default(1),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  startDate: z.string().optional(),
  dueDate: z.string().optional(),
  estimatedCost: z.string().default("0"),
  notes: z.string().optional(),
});
export type CreateWorkOrderDtoType = z.infer<typeof CreateWorkOrderDto>;

export const CreateProjectDto = z.object({
  code: z.string().min(1).max(20),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  startDate: z.string().optional(),
  dueDate: z.string().optional(),
  budget: z.string().default("0"),
  currency: z.string().default("PGK"),
  notes: z.string().optional(),
});
export type CreateProjectDtoType = z.infer<typeof CreateProjectDto>;

export const CreateProjectTaskDto = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  assignedTo: z.string().optional(),
  startDate: z.string().optional(),
  dueDate: z.string().optional(),
  estimatedHours: z.string().default("0"),
});
export type CreateProjectTaskDtoType = z.infer<typeof CreateProjectTaskDto>;
