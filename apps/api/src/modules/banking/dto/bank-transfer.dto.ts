import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateBankTransferDto = z.object({
  fromBankAccountId: z.string().uuid(),
  toBankAccountId: z.string().uuid(),
  date: z.string(),
  amount: moneyStringSchema,
  description: z.string().optional(),
  reference: z.string().max(255).optional(),
}).refine((d) => d.fromBankAccountId !== d.toBankAccountId, {
  message: "Source and destination bank account must differ",
  path: ["toBankAccountId"],
});

export type CreateBankTransferDtoType = z.infer<typeof CreateBankTransferDto>;
