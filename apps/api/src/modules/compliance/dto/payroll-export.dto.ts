import { z } from "zod";

export const PayrollExportQueryDto = z.object({
  payRunId: z.string().uuid().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  format: z.enum(["csv", "json"]).default("csv"),
  includeFields: z.array(z.string()).optional(),
});
export type PayrollExportQueryDtoType = z.infer<typeof PayrollExportQueryDto>;
