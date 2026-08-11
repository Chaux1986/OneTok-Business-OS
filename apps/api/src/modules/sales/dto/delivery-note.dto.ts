import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateDeliveryNoteDto = z.object({
  customerId: z.string().uuid(),
  date: z.string().min(1, "Date is required"),
  reference: z.string().optional(),
  notes: z.string().optional(),
  lines: z.array(
    z.object({
      description: z.string().min(1),
      quantity: moneyStringSchema.default("1"),
      unit: z.string().optional(),
      notes: z.string().optional(),
    }),
  ).min(1, "At least 1 line required"),
});
export type CreateDeliveryNoteDtoType = z.infer<typeof CreateDeliveryNoteDto>;

export const UpdateDeliveryNoteDto = z.object({
  date: z.string().optional(),
  reference: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
}).strict();
export type UpdateDeliveryNoteDtoType = z.infer<typeof UpdateDeliveryNoteDto>;
