import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateBudgetDto = z.object({
  projectId: z.string().uuid(),
  category: z.string().min(1).max(100),
  description: z.string().optional(),
  plannedAmount: moneyStringSchema.optional(),
  actualAmount: moneyStringSchema.optional(),
  currency: z.string().length(3).optional(),
  fiscalYear: z.string().length(4).optional(),
  notes: z.string().optional(),
});

export const UpdateBudgetDto = CreateBudgetDto.partial().omit({ projectId: true });

export type CreateBudgetDtoType = z.infer<typeof CreateBudgetDto>;
export type UpdateBudgetDtoType = z.infer<typeof UpdateBudgetDto>;
