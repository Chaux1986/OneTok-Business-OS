import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreatePaymentScheduleDto = z.object({
  payeeType: z.enum(["supplier", "employee", "other"]),
  payeeId: z.string().uuid().optional(),
  payeeName: z.string().min(1).max(255),
  bankAccountId: z.string().uuid().optional(),
  amount: moneyStringSchema,
  reference: z.string().optional(),
  frequency: z.enum(["weekly", "fortnightly", "monthly", "quarterly", "yearly"]),
  nextDate: z.string().min(1, "Next date is required"),
  endDate: z.string().optional(),
  notes: z.string().optional(),
});
export type CreatePaymentScheduleDtoType = z.infer<typeof CreatePaymentScheduleDto>;

export const UpdatePaymentScheduleDto = z.object({
  payeeType: z.enum(["supplier", "employee", "other"]).optional(),
  payeeId: z.string().uuid().optional().nullable(),
  payeeName: z.string().min(1).max(255).optional(),
  bankAccountId: z.string().uuid().optional().nullable(),
  amount: moneyStringSchema.optional(),
  reference: z.string().optional().nullable(),
  frequency: z.enum(["weekly", "fortnightly", "monthly", "quarterly", "yearly"]).optional(),
  nextDate: z.string().optional(),
  endDate: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  status: z.string().optional(),
}).strict();
export type UpdatePaymentScheduleDtoType = z.infer<typeof UpdatePaymentScheduleDto>;
