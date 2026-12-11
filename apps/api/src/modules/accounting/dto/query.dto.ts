import { z } from "zod";
import { moneyInputSchema } from "../../../lib/zod-money.js";

export const PeriodReportQueryDto = z.object({
  periodId: z.string().min(1),
});
export type PeriodReportQueryDtoType = z.infer<typeof PeriodReportQueryDto>;

export const OptionalPeriodQueryDto = z.object({
  periodId: z.string().optional(),
});
export type OptionalPeriodQueryDtoType = z.infer<typeof OptionalPeriodQueryDto>;

export const DateRangeQueryDto = z.object({
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
});
export type DateRangeQueryDtoType = z.infer<typeof DateRangeQueryDto>;

export const AsOfDateQueryDto = z.object({
  asOfDate: z.string().optional(),
});
export type AsOfDateQueryDtoType = z.infer<typeof AsOfDateQueryDto>;

export const CustomerStatementQueryDto = z.object({
  customerId: z.string().min(1),
});
export type CustomerStatementQueryDtoType = z.infer<typeof CustomerStatementQueryDto>;

export const SupplierStatementQueryDto = z.object({
  supplierId: z.string().min(1),
});
export type SupplierStatementQueryDtoType = z.infer<typeof SupplierStatementQueryDto>;

export const BudgetVsActualQueryDto = z.object({
  budgetId: z.string().min(1),
  periodId: z.string().min(1),
});
export type BudgetVsActualQueryDtoType = z.infer<typeof BudgetVsActualQueryDto>;

export const GeneralLedgerQueryDto = z.object({
  accountId: z.string().optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
});
export type GeneralLedgerQueryDtoType = z.infer<typeof GeneralLedgerQueryDto>;

export const ConsolidationQueryDto = z.object({
  periodId: z.string().optional(),
  reportingCurrency: z.string().optional(),
});
export type ConsolidationQueryDtoType = z.infer<typeof ConsolidationQueryDto>;

export const FinancialRatiosQueryDto = z.object({
  periodId: z.string().optional(),
});
export type FinancialRatiosQueryDtoType = z.infer<typeof FinancialRatiosQueryDto>;

export const ConvertAmountQueryDto = z.object({
  amount: moneyInputSchema,
  fromCurrency: z.string().length(3),
  toCurrency: z.string().length(3),
});
export type ConvertAmountQueryDtoType = z.infer<typeof ConvertAmountQueryDto>;

export const ReportingCurrencyQueryDto = z.object({
  periodId: z.string().optional(),
  reportingCurrency: z.string().optional(),
});
export type ReportingCurrencyQueryDtoType = z.infer<typeof ReportingCurrencyQueryDto>;

export const JournalListQueryDto = z.object({
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
});
export type JournalListQueryDtoType = z.infer<typeof JournalListQueryDto>;
