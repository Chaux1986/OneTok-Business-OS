import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreatePurchaseRequestDto = z.object({
  requestedBy: z.string().uuid(),
  date: z.string(),
  requiredDate: z.string().optional(),
  priority: z.string().default("medium"),
  department: z.string().optional(),
  description: z.string().optional(),
  notes: z.string().optional(),
  lines: z.array(
    z.object({
      description: z.string().min(1),
      quantity: moneyStringSchema.default("1"),
      estimatedUnitPrice: moneyStringSchema.default("0"),
      notes: z.string().optional(),
    }),
  ).min(1, "At least 1 line required"),
});
export type CreatePurchaseRequestDtoType = z.infer<typeof CreatePurchaseRequestDto>;
