import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateTrainingCourseDto = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  provider: z.string().optional(),
  duration: z.string().optional(),
  cost: moneyStringSchema.optional(),
  category: z.string().optional(),
  isMandatory: z.boolean().optional(),
});
export type CreateTrainingCourseDtoType = z.infer<typeof CreateTrainingCourseDto>;

export const EnrollEmployeeDto = z.object({
  employeeId: z.string().uuid(),
  courseId: z.string().uuid(),
  enrollmentDate: z.string().optional(),
});
export type EnrollEmployeeDtoType = z.infer<typeof EnrollEmployeeDto>;

export const UpdateEmployeeTrainingDto = z.object({
  status: z.string().optional(),
  completionDate: z.string().optional(),
  score: z.number().nonnegative().optional(),
  certificateUrl: z.string().optional(),
  notes: z.string().optional(),
});
export type UpdateEmployeeTrainingDtoType = z.infer<typeof UpdateEmployeeTrainingDto>;
