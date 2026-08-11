import { z } from "zod";

export const CreateDocumentVersionDto = z.object({
  documentId: z.string().uuid(),
  versionNumber: z.coerce.number(),
  storageKey: z.string().optional(),
  fileSize: z.coerce.number().optional(),
  uploadedBy: z.string().max(255).optional(),
  notes: z.string().optional(),
});

export const UpdateDocumentVersionDto = CreateDocumentVersionDto.partial();

export type CreateDocumentVersionDtoType = z.infer<typeof CreateDocumentVersionDto>;
export type UpdateDocumentVersionDtoType = z.infer<typeof UpdateDocumentVersionDto>;
