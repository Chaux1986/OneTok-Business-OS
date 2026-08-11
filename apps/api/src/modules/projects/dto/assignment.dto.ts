import { z } from "zod";

export const CreateAssignmentDto = z.object({
  projectId: z.string().uuid(),
  employeeName: z.string().min(1).max(255),
  employeeEmail: z.string().email().optional().or(z.literal("")),
  role: z.string().min(1).max(100),
  allocation: z.coerce.number().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  notes: z.string().max(500).optional(),
});

export const UpdateAssignmentDto = CreateAssignmentDto.partial().omit({ projectId: true });

export type CreateAssignmentDtoType = z.infer<typeof CreateAssignmentDto>;
export type UpdateAssignmentDtoType = z.infer<typeof UpdateAssignmentDto>;
