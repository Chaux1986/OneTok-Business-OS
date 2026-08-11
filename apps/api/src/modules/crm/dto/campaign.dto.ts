import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateCampaignDto = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  type: z.enum(["email", "social", "event", "advertising", "other"]).optional(),
  status: z.enum(["draft", "active", "completed", "cancelled"]).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  budget: moneyStringSchema.optional(),
  segmentId: z.string().uuid().optional(),
  targetCount: z.coerce.number().optional(),
  results: z.string().optional(),
});

export const UpdateCampaignDto = CreateCampaignDto.partial();

export type CreateCampaignDtoType = z.infer<typeof CreateCampaignDto>;
export type UpdateCampaignDtoType = z.infer<typeof UpdateCampaignDto>;
