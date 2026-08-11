import { z } from "zod";

export const CreateAssetTransferDto = z.object({
  assetId: z.string().uuid(),
  toLocation: z.string().min(1),
  fromLocation: z.string().optional(),
  fromDepartment: z.string().optional(),
  toDepartment: z.string().optional(),
  transferDate: z.string().min(1),
  reason: z.string().optional(),
  authorizedBy: z.string().optional(),
  notes: z.string().optional(),
});
export type CreateAssetTransferDtoType = z.infer<typeof CreateAssetTransferDto>;
