import { NotFoundError } from "@onetok/shared";
import type { DocumentRepository } from "../repositories/document.repository.js";
import type { CreateDocumentDtoType } from "../dto/document.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class DocumentService {
  constructor(private readonly repo: DocumentRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByFolder(folderId: string, companyId: string) {
    return this.repo.findByFolderIdInCompany(folderId, companyId);
  }

  async getById(id: string, companyId: string) {
    const document = await this.repo.findById(id);
    if (!document || document.companyId !== companyId) throw new NotFoundError("Document not found");
    return document;
  }

  async create(data: CreateDocumentDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      folderId: data.folderId || null,
      name: data.name,
      description: data.description || null,
      fileType: data.fileType || null,
      fileSize: data.fileSize || null,
      storageKey: data.storageKey || null,
      uploadedBy: data.uploadedBy || null,
      isArchived: data.isArchived ?? false,
    });
  }

  async update(id: string, data: Partial<CreateDocumentDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Document not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["description", "fileType", "storageKey", "uploadedBy"], dropEmpty: ["fileSize"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Document not found");
    return this.repo.delete(id);
  }
}
