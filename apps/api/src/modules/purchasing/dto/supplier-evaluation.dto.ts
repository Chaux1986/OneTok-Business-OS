import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateSupplierEvaluationDto = z.object({
  supplierId: z.string().uuid(),
  evaluatedBy: z.string().uuid().optional().nullable(),
  notes: z.string().optional(),
  criteria: z.array(
    z.object({
      criterionName: z.string().min(1),
      score: moneyStringSchema,
      maxScore: moneyStringSchema.default("5"),
      comments: z.string().optional(),
    }),
  ).min(1, "At least 1 criterion required"),
});
export type CreateSupplierEvaluationDtoType = z.infer<typeof CreateSupplierEvaluationDto>;
