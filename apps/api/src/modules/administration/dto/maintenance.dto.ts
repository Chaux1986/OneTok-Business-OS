import { z } from "zod";

export const CreateMaintenanceLogDto = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  category: z.string().optional(),
  startedAt: z.string().optional(),
  completedAt: z.string().optional(),
  status: z.string().optional(),
});

export const UpdateMaintenanceLogDto = CreateMaintenanceLogDto.partial();

export type CreateMaintenanceLogDtoType = z.infer<typeof CreateMaintenanceLogDto>;
export type UpdateMaintenanceLogDtoType = z.infer<typeof UpdateMaintenanceLogDto>;
