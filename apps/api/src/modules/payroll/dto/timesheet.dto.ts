import { z } from "zod";

export const CreateTimesheetDto = z.object({
  employeeId: z.string().uuid(),
  date: z.string().min(1),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  breakDuration: z.number().min(0).optional(),
  totalHours: z.string().min(1),
  description: z.string().optional(),
  projectId: z.string().uuid().or(z.literal("")).optional(),
});
export type CreateTimesheetDtoType = z.infer<typeof CreateTimesheetDto>;
