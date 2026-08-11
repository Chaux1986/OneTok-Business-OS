import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateRfqDto = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  issueDate: z.string().min(1, "Issue date is required"),
  closingDate: z.string().optional(),
  currency: z.string().default("PGK"),
  notes: z.string().optional(),
  supplierIds: z.array(z.string().uuid()).optional(),
  lines: z.array(
    z.object({
      description: z.string().min(1),
      quantity: moneyStringSchema.default("1"),
    }),
  ).min(1, "At least 1 line required"),
});
export type CreateRfqDtoType = z.infer<typeof CreateRfqDto>;

export const CreateRfqResponseDto = z.object({
  rfqId: z.string().uuid(),
  supplierId: z.string().uuid(),
  notes: z.string().optional(),
  totalAmount: moneyStringSchema.default("0"),
  currency: z.string().default("PGK"),
  lineItems: z.array(
    z.object({
      rfqLineId: z.string().uuid(),
      unitPrice: moneyStringSchema.default("0"),
      notes: z.string().optional(),
    }),
  ).optional(),
});
export type CreateRfqResponseDtoType = z.infer<typeof CreateRfqResponseDto>;
