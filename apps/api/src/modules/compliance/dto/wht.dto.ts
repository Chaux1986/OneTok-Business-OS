import { z } from "zod";
import { moneyStringSchema, percentStringSchema } from "../../../lib/zod-money.js";

export const CreateWhtRecordDto = z.object({
  supplierId: z.string().uuid().optional(),
  recipientName: z.string().optional(),
  recipientTaxNumber: z.string().optional(),
  invoiceNumber: z.string().optional(),
  grossAmount: moneyStringSchema.default("0"),
  whtRate: percentStringSchema.default("0"),
  transactionDate: z.string().optional(),
  filingPeriod: z.string().optional(),
  notes: z.string().optional(),
});
export type CreateWhtRecordDtoType = z.infer<typeof CreateWhtRecordDto>;
