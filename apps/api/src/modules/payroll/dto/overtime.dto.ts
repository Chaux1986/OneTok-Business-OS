import { z } from "zod";

export const CreateOvertimeDto = z.object({
  employeeId: z.string().uuid(),
  date: z.string().min(1),
  hours: z.string().default("0"),
  rateMultiplier: z.string().default("1.5"),
  type: z.enum(["time_and_half", "double_time", "double_time_and_half", "other"]).default("time_and_half"),
  description: z.string().optional(),
});
export type CreateOvertimeDtoType = z.infer<typeof CreateOvertimeDto>;
