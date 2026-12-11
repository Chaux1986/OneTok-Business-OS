import { z } from "zod";

export const CreatePipelineDto = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
});
export type CreatePipelineDtoType = z.infer<typeof CreatePipelineDto>;

export const CreatePipelineStageDto = z.object({
  name: z.string().min(1).max(100),
  color: z.string().max(20).optional(),
  sortOrder: z.number().int().nonnegative().optional(),
});
export type CreatePipelineStageDtoType = z.infer<typeof CreatePipelineStageDto>;

export const MoveLeadDto = z.object({
  leadId: z.string().uuid(),
  stageId: z.string().uuid(),
});
export type MoveLeadDtoType = z.infer<typeof MoveLeadDto>;
