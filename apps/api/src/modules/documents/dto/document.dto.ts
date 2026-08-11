import { z } from "zod";

export const CreateDocumentDto = z.object({
  name: z.string().min(1).max(255),
  folderId: z.string().uuid().optional(),
  description: z.string().optional(),
  fileType: z.string().max(50).optional(),
  fileSize: z.coerce.number().optional(),
  storageKey: z.string().optional(),
  uploadedBy: z.string().max(255).optional(),
  isArchived: z.boolean().optional(),
});

export const UpdateDocumentDto = CreateDocumentDto.partial();

export type CreateDocumentDtoType = z.infer<typeof CreateDocumentDto>;
export type UpdateDocumentDtoType = z.infer<typeof UpdateDocumentDto>;
