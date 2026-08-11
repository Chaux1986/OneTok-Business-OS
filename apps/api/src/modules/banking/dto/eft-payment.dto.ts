import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateEftPaymentDto = z.object({
  bankAccountId: z.string().uuid(),
  payeeName: z.string().min(1).max(255),
  payeeBankCode: z.string().optional(),
  payeeAccountNumber: z.string().min(1).max(50),
  payeeBsb: z.string().optional(),
  amount: moneyStringSchema,
  reference: z.string().optional(),
  paymentDate: z.string().optional(),
});
export type CreateEftPaymentDtoType = z.infer<typeof CreateEftPaymentDto>;

export const UpdateEftPaymentDto = z.object({
  bankAccountId: z.string().uuid().optional(),
  payeeName: z.string().min(1).max(255).optional(),
  payeeBankCode: z.string().optional().nullable(),
  payeeAccountNumber: z.string().min(1).max(50).optional(),
  payeeBsb: z.string().optional().nullable(),
  amount: moneyStringSchema.optional(),
  reference: z.string().optional().nullable(),
  paymentDate: z.string().optional().nullable(),
}).strict();
export type UpdateEftPaymentDtoType = z.infer<typeof UpdateEftPaymentDto>;
