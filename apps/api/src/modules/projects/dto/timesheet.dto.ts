import { z } from "zod";

export const CreateTimesheetDto = z.object({
  projectId: z.string().uuid(),
  employeeName: z.string().min(1).max(255),
  taskDescription: z.string().optional(),
  date: z.string().min(1),
  hours: z.coerce.number().optional(),
  overtimeHours: z.coerce.number().optional(),
  status: z.enum(["draft", "submitted", "approved", "rejected"]).optional(),
  approvedBy: z.string().max(255).optional(),
  notes: z.string().optional(),
});

export const UpdateTimesheetDto = CreateTimesheetDto.partial().omit({ projectId: true });

export type CreateTimesheetDtoType = z.infer<typeof CreateTimesheetDto>;
export type UpdateTimesheetDtoType = z.infer<typeof UpdateTimesheetDto>;
