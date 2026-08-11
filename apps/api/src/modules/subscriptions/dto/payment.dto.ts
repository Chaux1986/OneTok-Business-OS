import { z } from "zod";

export const CreatePaymentDto = z.object({
  invoiceId: z.string().optional(),
  amount: z.string().optional(),
  method: z.string().optional(),
  reference: z.string().optional(),
  status: z.string().optional(),
  paidAt: z.string().optional(),
});
export type CreatePaymentDtoType = z.infer<typeof CreatePaymentDto>;

export const UpdatePaymentDto = CreatePaymentDto.partial();
export type UpdatePaymentDtoType = z.infer<typeof UpdatePaymentDto>;
