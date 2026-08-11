import { z } from "zod";

export const CreateDocumentFolderDto = z.object({
  name: z.string().min(1).max(255),
  parentId: z.string().uuid().optional(),
  description: z.string().optional(),
});

export const UpdateDocumentFolderDto = CreateDocumentFolderDto.partial();

export type CreateDocumentFolderDtoType = z.infer<typeof CreateDocumentFolderDto>;
export type UpdateDocumentFolderDtoType = z.infer<typeof UpdateDocumentFolderDto>;
