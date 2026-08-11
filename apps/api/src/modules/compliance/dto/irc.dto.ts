import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateIrcRecordDto = z.object({
  filingPeriod: z.string().min(1).max(10),
  filingYear: z.string().min(4).max(4),
  taxType: z.enum(["SWT", "CIT", "WHT"]).default("SWT"),
  totalTaxable: moneyStringSchema.default("0"),
  totalTaxPaid: moneyStringSchema.default("0"),
  totalPenalties: moneyStringSchema.optional(),
  filingDate: z.string().optional(),
  dueDate: z.string().optional(),
  notes: z.string().optional(),
});
export type CreateIrcRecordDtoType = z.infer<typeof CreateIrcRecordDto>;
