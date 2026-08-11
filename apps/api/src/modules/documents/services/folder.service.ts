import { NotFoundError } from "@onetok/shared";
import type { DocumentFolderRepository } from "../repositories/folder.repository.js";
import type { CreateDocumentFolderDtoType } from "../dto/folder.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class DocumentFolderService {
  constructor(private readonly repo: DocumentFolderRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const folder = await this.repo.findById(id);
    if (!folder || folder.companyId !== companyId) throw new NotFoundError("Document folder not found");
    return folder;
  }

  async create(data: CreateDocumentFolderDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      parentId: data.parentId || null,
      name: data.name,
      description: data.description || null,
    });
  }

  async update(id: string, data: Partial<CreateDocumentFolderDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Document folder not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["description"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Document folder not found");
    return this.repo.delete(id);
  }
}
