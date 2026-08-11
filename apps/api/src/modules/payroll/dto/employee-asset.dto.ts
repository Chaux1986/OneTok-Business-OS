import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateEmployeeAssetDto = z.object({
  employeeId: z.string().uuid(),
  assetName: z.string().min(1),
  assetType: z.string().min(1),
  serialNumber: z.string().optional(),
  value: moneyStringSchema.optional(),
  assignedDate: z.string().min(1),
  condition: z.string().optional(),
  notes: z.string().optional(),
});
export type CreateEmployeeAssetDtoType = z.infer<typeof CreateEmployeeAssetDto>;
