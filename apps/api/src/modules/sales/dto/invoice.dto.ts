import { z } from "zod";
import { moneyStringSchema, percentStringSchema } from "../../../lib/zod-money.js";

const InvoiceLineDto = z.object({
  description: z.string().min(1),
  quantity: moneyStringSchema.default("1"),
  unitPrice: moneyStringSchema.default("0"),
  discount: moneyStringSchema.default("0"),
  taxRate: percentStringSchema.default("10"),
});

export const CreateInvoiceDto = z.object({
  customerId: z.string().uuid(),
  date: z.string().min(1, "Date is required"),
  dueDate: z.string().min(1, "Due date is required"),
  currency: z.string().default("PGK"),
  description: z.string().optional(),
  reference: z.string().max(255).optional(),
  lines: z.array(InvoiceLineDto).min(1, "At least 1 line required"),
});


export type CreateInvoiceDtoType = z.infer<typeof CreateInvoiceDto>;


export const CreateQuoteDto = z.object({
  customerId: z.string().uuid(),
  date: z.string().min(1, "Date is required"),
  validUntil: z.string().optional(),
  description: z.string().optional(),
  notes: z.string().optional(),
  lines: z.array(InvoiceLineDto).min(1, "At least 1 line required"),
});


export type CreateQuoteDtoType = z.infer<typeof CreateQuoteDto>;


export const CreateReceiptDto = z.object({
  customerId: z.string().uuid(),
  invoiceId: z.string().uuid().optional(),
  date: z.string().min(1, "Date is required"),
  amount: moneyStringSchema,
  paymentMethod: z.string().default("cash"),
  reference: z.string().max(255).optional(),
  notes: z.string().optional(),
});
