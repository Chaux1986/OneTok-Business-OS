import { z } from "zod";

export const CreateDocumentShareDto = z.object({
  documentId: z.string().uuid().optional(),
  folderId: z.string().uuid().optional(),
  sharedWith: z.string().min(1).max(255),
  accessLevel: z.string().max(20).optional(),
});

export const UpdateDocumentShareDto = CreateDocumentShareDto.partial();

export type CreateDocumentShareDtoType = z.infer<typeof CreateDocumentShareDto>;
export type UpdateDocumentShareDtoType = z.infer<typeof UpdateDocumentShareDto>;
