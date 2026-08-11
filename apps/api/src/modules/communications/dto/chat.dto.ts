import { z } from "zod";

export const CreateChatMessageDto = z.object({
  senderName: z.string().optional(),
  channel: z.string().optional(),
  content: z.string().optional(),
  sentAt: z.string().optional(),
});
export type CreateChatMessageDtoType = z.infer<typeof CreateChatMessageDto>;
export const UpdateChatMessageDto = CreateChatMessageDto.partial();
export type UpdateChatMessageDtoType = z.infer<typeof UpdateChatMessageDto>;
