import { z } from "zod";

export const CreateAnnouncementDto = z.object({
  title: z.string().min(1),
  body: z.string().optional(),
  audience: z.string().optional(),
  publishedAt: z.string().optional(),
});
export type CreateAnnouncementDtoType = z.infer<typeof CreateAnnouncementDto>;
export const UpdateAnnouncementDto = CreateAnnouncementDto.partial();
export type UpdateAnnouncementDtoType = z.infer<typeof UpdateAnnouncementDto>;
