import { z } from "zod";

export const CreateReportDto = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  reportType: z.string().optional(),
  config: z.string().optional(),
  createdBy: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const UpdateReportDto = CreateReportDto.partial();

export type CreateReportDtoType = z.infer<typeof CreateReportDto>;
export type UpdateReportDtoType = z.infer<typeof UpdateReportDto>;
