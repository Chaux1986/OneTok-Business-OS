import { z } from "zod";

export const CreateBillingInvoiceDto = z.object({
  subscriptionId: z.string().optional(),
  number: z.string().optional(),
  amount: z.string().optional(),
  status: z.string().optional(),
  dueDate: z.string().optional(),
  issuedDate: z.string().optional(),
  paidAt: z.string().optional(),
});
export type CreateBillingInvoiceDtoType = z.infer<typeof CreateBillingInvoiceDto>;

export const UpdateBillingInvoiceDto = CreateBillingInvoiceDto.partial();
export type UpdateBillingInvoiceDtoType = z.infer<typeof UpdateBillingInvoiceDto>;
