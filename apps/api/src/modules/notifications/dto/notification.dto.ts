import { z } from "zod";

export const CreateNotificationDto = z.object({
  userId: z.string().uuid(),
  type: z.string().min(1).max(50),
  title: z.string().min(1).max(255),
  message: z.string().optional(),
  link: z.string().max(500).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type CreateNotificationDtoType = z.infer<typeof CreateNotificationDto>;
