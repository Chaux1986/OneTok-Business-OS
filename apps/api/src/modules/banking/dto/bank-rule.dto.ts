import { z } from "zod";

export const CreateBankRuleDto = z.object({
  name: z.string().min(1).max(255),
  conditionField: z.string().min(1),
  conditionOperator: z.enum(["equals", "contains", "starts_with", "ends_with", "greater_than", "less_than"]),
  conditionValue: z.string().min(1),
  actionType: z.enum(["categorize", "set_payee", "set_reference", "flag"]),
  actionValue: z.string().optional(),
  priority: z.number().int().default(0),
});
export type CreateBankRuleDtoType = z.infer<typeof CreateBankRuleDto>;

export const UpdateBankRuleDto = z.object({
  name: z.string().min(1).max(255).optional(),
  conditionField: z.string().min(1).optional(),
  conditionOperator: z.enum(["equals", "contains", "starts_with", "ends_with", "greater_than", "less_than"]).optional(),
  conditionValue: z.string().min(1).optional(),
  actionType: z.enum(["categorize", "set_payee", "set_reference", "flag"]).optional(),
  actionValue: z.string().optional().nullable(),
  enabled: z.boolean().optional(),
  priority: z.number().int().optional(),
}).strict();
export type UpdateBankRuleDtoType = z.infer<typeof UpdateBankRuleDto>;
