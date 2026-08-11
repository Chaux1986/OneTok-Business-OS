import { z } from "zod";


export const RecurringTemplateLine = z.object({
  accountId: z.string().uuid(),
  description: z.string().optional(),
  debit: z.string().default("0"),
  credit: z.string().default("0"),
});


export const CreateRecurringTemplateDto = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  type: z.string().default("general"),
  frequency: z.enum(["daily", "weekly", "monthly", "quarterly", "yearly"]),
  interval: z.coerce.number().int().min(1).default(1),
  dayOfMonth: z.coerce.number().int().min(1).max(31).optional(),
  dayOfWeek: z.coerce.number().int().min(0).max(6).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().optional(),
  reference: z.string().max(255).optional(),
  lines: z.array(RecurringTemplateLine).min(2, "At least 2 lines required"),
});


export const UpdateRecurringTemplateDto = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  type: z.string().optional(),
  frequency: z.enum(["daily", "weekly", "monthly", "quarterly", "yearly"]).optional(),
  interval: z.coerce.number().int().min(1).optional(),
  dayOfMonth: z.coerce.number().int().min(1).max(31).optional(),
  dayOfWeek: z.coerce.number().int().min(0).max(6).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  nextDate: z.string().optional(),
  status: z.enum(["active", "paused", "completed"]).optional(),
  reference: z.string().max(255).optional(),
  lines: z.array(RecurringTemplateLine).min(2).optional(),
});


export type CreateRecurringTemplateDtoType = z.infer<typeof CreateRecurringTemplateDto>;
export type UpdateRecurringTemplateDtoType = z.infer<typeof UpdateRecurringTemplateDto>;
