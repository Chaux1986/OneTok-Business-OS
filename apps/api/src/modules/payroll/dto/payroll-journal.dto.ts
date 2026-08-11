import { z } from "zod";

export const CreatePayrollJournalDto = z.object({
  payRunId: z.string().uuid(),
  journalDate: z.string().min(1, "Journal date is required"),
  description: z.string().optional(),
});
export type CreatePayrollJournalDtoType = z.infer<typeof CreatePayrollJournalDto>;
