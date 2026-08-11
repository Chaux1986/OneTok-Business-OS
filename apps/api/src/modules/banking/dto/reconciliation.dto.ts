import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateReconciliationDto = z.object({
  bankAccountId: z.string().uuid(),
  statementDate: z.string().min(1, "Statement date is required"),
  statementEndBalance: moneyStringSchema,
  notes: z.string().optional(),
});
export type CreateReconciliationDtoType = z.infer<typeof CreateReconciliationDto>;

export const ToggleMatchDto = z.object({
  entryId: z.string().uuid(),
});
export type ToggleMatchDtoType = z.infer<typeof ToggleMatchDto>;
