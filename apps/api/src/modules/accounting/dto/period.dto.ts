import { z } from "zod";


export const CreatePeriodDto = z.object({
  name: z.string().min(1).max(100),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  isFiscalYear: z
    .boolean()
    .default(false),
});


export type CreatePeriodDtoType =
  z.infer<typeof CreatePeriodDto>;
