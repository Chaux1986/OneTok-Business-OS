import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateAssetDisposalDto = z.object({
  assetId: z.string().uuid(),
  disposalDate: z.string().min(1),
  disposalMethod: z.string().min(1),
  proceeds: moneyStringSchema.optional(),
  cost: moneyStringSchema.optional(),
  reason: z.string().optional(),
  notes: z.string().optional(),
});
export type CreateAssetDisposalDtoType = z.infer<typeof CreateAssetDisposalDto>;
