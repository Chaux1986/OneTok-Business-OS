import { z } from "zod";

export const CreateInteractionDto = z.object({
  accountId: z.string().uuid().optional(),
  contactId: z.string().uuid().optional(),
  type: z.enum(["call", "email", "meeting", "note", "other"]).optional(),
  direction: z.enum(["inbound", "outbound"]).optional(),
  subject: z.string().min(1).max(255),
  description: z.string().optional(),
  occurredAt: z.string().optional(),
});

export const UpdateInteractionDto = CreateInteractionDto.partial();

export type CreateInteractionDtoType = z.infer<typeof CreateInteractionDto>;
export type UpdateInteractionDtoType = z.infer<typeof UpdateInteractionDto>;
