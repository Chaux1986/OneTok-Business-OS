import { z } from "zod";

export const CreatePerformanceReviewDto = z.object({
  employeeId: z.string().uuid(),
  reviewerId: z.string().uuid().optional(),
  reviewPeriod: z.string(),
  reviewYear: z.string(),
  rating: z.number().int().min(1).max(10).optional(),
  strengths: z.string().optional(),
  areasForImprovement: z.string().optional(),
  goals: z.string().optional(),
  comments: z.string().optional(),
  reviewDate: z.string().optional(),
});
export type CreatePerformanceReviewDtoType = z.infer<typeof CreatePerformanceReviewDto>;
