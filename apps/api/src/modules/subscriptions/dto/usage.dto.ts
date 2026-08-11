import { z } from "zod";

export const CreateUsageRecordDto = z.object({
  subscriptionId: z.string().optional(),
  metric: z.string().min(1),
  quantity: z.string().optional(),
  period: z.string().optional(),
  recordedAt: z.string().optional(),
});
export type CreateUsageRecordDtoType = z.infer<typeof CreateUsageRecordDto>;

export const UpdateUsageRecordDto = CreateUsageRecordDto.partial();
export type UpdateUsageRecordDtoType = z.infer<typeof UpdateUsageRecordDto>;
