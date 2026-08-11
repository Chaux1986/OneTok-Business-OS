import { z } from "zod";

export const CreateFeedbackDto = z.object({
  customerName: z.string().optional(),
  subject: z.string().optional(),
  rating: z.number().optional(),
  comments: z.string().optional(),
  status: z.string().optional(),
});
export type CreateFeedbackDtoType = z.infer<typeof CreateFeedbackDto>;
export const UpdateFeedbackDto = CreateFeedbackDto.partial();
export type UpdateFeedbackDtoType = z.infer<typeof UpdateFeedbackDto>;
