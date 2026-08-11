import { z } from "zod";


export const JournalEntryType = z.enum([
  "general",
  "manual",
  "recurring",
  "reversing",
  "adjusting",
  "closing",
  "opening",
]);


const AmountString = z
  .string()
  .regex(
    /^\d+(\.\d{1,4})?$/,
    "Amount must be a non-negative number with up to 4 decimal places",
  )
  .default("0");


export const CreateJournalEntryDto = z.object({
  date: z
    .string()
    .refine(
      (value) =>
        !Number.isNaN(Date.parse(value)),
      "Date must be a valid date",
    ),
  type: JournalEntryType.default("general"),
  description: z
    .string()
    .max(2000)
    .optional(),
  reference: z
    .string()
    .max(255)
    .optional(),
  lines: z
    .array(
      z.object({
        accountId: z.string().uuid(),
        debit: AmountString,
        credit: AmountString,
        description: z
          .string()
          .max(2000)
          .optional(),
      }),
    )
    .min(2, "At least 2 lines required"),
});


export type CreateJournalEntryDtoType =
  z.infer<typeof CreateJournalEntryDto>;


export const VoidJournalEntryDto = z.object({
  reason: z.string().min(1),
});
