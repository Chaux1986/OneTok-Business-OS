import { z } from "zod";

export const CreateLeaveRequestDto = z.object({
  employeeId: z.string().uuid(),
  leaveType: z.enum(["annual", "sick", "maternity", "paternity", "unpaid", "bereavement", "other"]),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  days: z.number().int().min(1),
  reason: z.string().optional(),
});
export type CreateLeaveRequestDtoType = z.infer<typeof CreateLeaveRequestDto>;
