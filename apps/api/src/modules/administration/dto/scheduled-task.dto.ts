import { z } from "zod";

export const CreateScheduledTaskDto = z.object({
  name: z.string().min(1),
  taskType: z.string().optional(),
  cronExpression: z.string().optional(),
  lastRunAt: z.string().optional(),
  nextRunAt: z.string().optional(),
  status: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const UpdateScheduledTaskDto = CreateScheduledTaskDto.partial();

export type CreateScheduledTaskDtoType = z.infer<typeof CreateScheduledTaskDto>;
export type UpdateScheduledTaskDtoType = z.infer<typeof UpdateScheduledTaskDto>;
