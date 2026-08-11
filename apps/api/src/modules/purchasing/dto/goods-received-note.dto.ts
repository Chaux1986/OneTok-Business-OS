import { z } from "zod";
import { moneyStringSchema } from "../../../lib/zod-money.js";

export const CreateGoodsReceivedNoteDto = z.object({
  purchaseOrderId: z.string().uuid().optional().nullable(),
  supplierId: z.string().uuid(),
  receivedDate: z.string().min(1, "Received date is required"),
  deliveryNoteNumber: z.string().optional(),
  receivedBy: z.string().uuid().optional().nullable(),
  notes: z.string().optional(),
  lines: z.array(
    z.object({
      description: z.string().min(1),
      quantityOrdered: moneyStringSchema.default("0"),
      quantityReceived: moneyStringSchema.default("0"),
      quantityAccepted: moneyStringSchema.default("0"),
      quantityRejected: moneyStringSchema.default("0"),
      rejectionReason: z.string().optional(),
    }),
  ).min(1, "At least 1 line required"),
});
export type CreateGoodsReceivedNoteDtoType = z.infer<typeof CreateGoodsReceivedNoteDto>;
