import { z } from "zod";

export const CreateAttendanceDto = z.object({
  employeeId: z.string().uuid(),
  date: z.string().min(1),
  clockIn: z.string().optional(),
  clockOut: z.string().optional(),
  status: z.enum(["present", "absent", "late", "half_day", "leave", "holiday"]).default("present"),
  notes: z.string().optional(),
});
export type CreateAttendanceDtoType = z.infer<typeof CreateAttendanceDto>;
