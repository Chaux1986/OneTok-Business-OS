import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateAssetMaintenanceDto = z.object({
  assetId: z.string().uuid(),
  maintenanceDate: z.string().min(1),
  maintenanceType: z.string().min(1),
  description: z.string().optional(),
  cost: moneyStringSchema.optional(),
  provider: z.string().optional(),
  notes: z.string().optional(),
  nextMaintenanceDate: z.string().optional(),
});
export type CreateAssetMaintenanceDtoType = z.infer<typeof CreateAssetMaintenanceDto>;
