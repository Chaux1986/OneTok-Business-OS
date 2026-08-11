import { z } from "zod";
import { moneyStringSchema, percentStringSchema } from "../../../lib/zod-money.js";

export const CreateSwtBracketDto = z.object({
  bracketOrder: z.number().int(),
  fromAmount: moneyStringSchema.default("0"),
  toAmount: moneyStringSchema.default("999999"),
  rate: percentStringSchema.default("0"),
  bracketLabel: z.string().min(1).max(50),
});
export type CreateSwtBracketDtoType = z.infer<typeof CreateSwtBracketDto>;
