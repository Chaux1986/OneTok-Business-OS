import { z } from "zod";

export const CreateBiDashboardDto = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  layout: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const UpdateBiDashboardDto = CreateBiDashboardDto.partial();

export type CreateBiDashboardDtoType = z.infer<typeof CreateBiDashboardDto>;
export type UpdateBiDashboardDtoType = z.infer<typeof UpdateBiDashboardDto>;
