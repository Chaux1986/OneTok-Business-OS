import { z } from "zod";

export const CreateAssetCategoryDto = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  depreciationMethod: z.string().optional(),
  usefulLifeMonths: z.string().optional(),
  isActive: z.boolean().optional(),
});
export type CreateAssetCategoryDtoType = z.infer<typeof CreateAssetCategoryDto>;
