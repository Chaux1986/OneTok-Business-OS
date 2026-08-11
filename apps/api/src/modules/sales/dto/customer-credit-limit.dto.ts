import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const UpdateCustomerCreditLimitDto = z.object({
  creditLimit: moneyStringSchema,
});
export type UpdateCustomerCreditLimitDtoType = z.infer<typeof UpdateCustomerCreditLimitDto>;
