import { z } from "zod";

export const CreateCollectionDto = z.object({
  customerId: z.string().uuid(),
  invoiceId: z.string().uuid().optional(),
  assignedTo: z.string().uuid().optional(),
  contactMethod: z.string().optional(),
  notes: z.string().optional(),
  followUpDate: z.string().optional(),
});
export type CreateCollectionDtoType = z.infer<typeof CreateCollectionDto>;

export const UpdateCollectionDto = z.object({
  assignedTo: z.string().uuid().optional().nullable(),
  contactMethod: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  followUpDate: z.string().optional().nullable(),
}).strict();
export type UpdateCollectionDtoType = z.infer<typeof UpdateCollectionDto>;
