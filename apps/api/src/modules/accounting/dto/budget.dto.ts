import { z } from "zod";

export const CreateBudgetLineDto = z.object({
  accountId: z.string().min(1),
  month: z.string().regex(/^(0[1-9]|1[0-2])$/, "Month must be 01-12"),
  amount: z.string().min(1),
});

export const CreateBudgetDto = z.object({
  name: z.string().min(1),
  fiscalYear: z.string().regex(/^\d{4}$/, "Fiscal year must be YYYY"),
  description: z.string().optional(),
  lines: z.array(CreateBudgetLineDto).optional(),
});

export const UpdateBudgetDto = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  status: z.enum(["draft", "active", "closed"]).optional(),
  lines: z.array(CreateBudgetLineDto).optional(),
});

export type CreateBudgetDtoType = z.infer<typeof CreateBudgetDto>;
export type UpdateBudgetDtoType = z.infer<typeof UpdateBudgetDto>;
