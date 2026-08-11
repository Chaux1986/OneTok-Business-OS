import { z } from "zod";

export const CreateDocumentTagDto = z.object({
  name: z.string().min(1).max(100),
  color: z.string().max(50).optional(),
  isActive: z.boolean().optional(),
});

export const UpdateDocumentTagDto = CreateDocumentTagDto.partial();

export type CreateDocumentTagDtoType = z.infer<typeof CreateDocumentTagDto>;
export type UpdateDocumentTagDtoType = z.infer<typeof UpdateDocumentTagDto>;
