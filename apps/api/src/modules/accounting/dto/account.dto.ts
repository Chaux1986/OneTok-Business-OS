import { z } from "zod";


export const AccountType = z.enum([
  "asset",
  "liability",
  "equity",
  "income",
  "expense",
  "cogs",
  "other_income",
  "other_expense",
]);


export const CreateAccountDto = z.object({
  code: z
    .string()
    .min(1)
    .max(20),
  name: z
    .string()
    .min(1)
    .max(255),
  type: AccountType,
  subType: z
    .string()
    .max(30)
    .optional(),
  parentId: z
    .string()
    .uuid()
    .optional(),
  description: z
    .string()
    .optional(),
  currency: z
    .string()
    .length(3)
    .default("PGK"),
});


export type CreateAccountDtoType =
  z.infer<typeof CreateAccountDto>;


export const UpdateAccountDto = z.object({
  name: z
    .string()
    .min(1)
    .max(255)
    .optional(),
  description: z
    .string()
    .optional(),
  subType: z
    .string()
    .max(30)
    .optional(),
  isActive: z.boolean().optional(),
  parentId: z
    .string()
    .uuid()
    .optional()
    .nullable(),
});
