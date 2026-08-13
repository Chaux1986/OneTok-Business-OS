import { z } from "zod";

export const GenerateInvoiceDto = z.object({
  subscriptionId: z.string().min(1),
  period: z.string().min(1).optional(),
  dueDays: z.number().int().min(1).max(365).optional(),
});
export type GenerateInvoiceDtoType = z.infer<typeof GenerateInvoiceDto>;

export const ChangePlanDto = z.object({
  planId: z.string().min(1),
});
export type ChangePlanDtoType = z.infer<typeof ChangePlanDto>;

export const RecordPaymentDto = z.object({
  amount: z.string().min(1),
  method: z.string().optional(),
  reference: z.string().optional(),
});
export type RecordPaymentDtoType = z.infer<typeof RecordPaymentDto>;

export const CancelSubscriptionDto = z.object({
  reason: z.string().optional(),
});
export type CancelSubscriptionDtoType = z.infer<typeof CancelSubscriptionDto>;
