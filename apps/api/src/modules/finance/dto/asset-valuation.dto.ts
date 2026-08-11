import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateAssetValuationDto = z.object({
  assetId: z.string().uuid(),
  valuationDate: z.string().min(1),
  newValue: moneyStringSchema.min(1),
  previousValue: moneyStringSchema.optional(),
  valuationMethod: z.string().optional(),
  performedBy: z.string().optional(),
  notes: z.string().optional(),
});
export type CreateAssetValuationDtoType = z.infer<typeof CreateAssetValuationDto>;
