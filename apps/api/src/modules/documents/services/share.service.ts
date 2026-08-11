import { NotFoundError } from "@onetok/shared";
import type { DocumentShareRepository } from "../repositories/share.repository.js";
import type { DocumentRepository } from "../repositories/document.repository.js";
import type { DocumentFolderRepository } from "../repositories/folder.repository.js";
import type { CreateDocumentShareDtoType } from "../dto/share.dto.js";

export class DocumentShareService {
  constructor(
    private readonly repo: DocumentShareRepository,
    private readonly documentRepo: DocumentRepository,
    private readonly folderRepo: DocumentFolderRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByDocument(documentId: string, companyId: string) {
    return this.repo.findByDocumentIdInCompany(documentId, companyId);
  }

  async getById(id: string, companyId: string) {
    const share = await this.repo.findById(id);
    if (!share || share.companyId !== companyId) throw new NotFoundError("Document share not found");
    return share;
  }

  async create(data: CreateDocumentShareDtoType & { companyId: string }) {
    if (data.documentId) {
      const document = await this.documentRepo.findById(data.documentId);
      if (!document || document.companyId !== data.companyId) throw new NotFoundError("Document not found");
    }
    if (data.folderId) {
      const folder = await this.folderRepo.findById(data.folderId);
      if (!folder || folder.companyId !== data.companyId) throw new NotFoundError("Folder not found");
    }
    return this.repo.create({
      companyId: data.companyId,
      documentId: data.documentId || null,
      folderId: data.folderId || null,
      sharedWith: data.sharedWith,
      accessLevel: data.accessLevel || "view",
    });
  }

  async update(id: string, data: Partial<CreateDocumentShareDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Document share not found");
    if (data.documentId) {
      const document = await this.documentRepo.findById(data.documentId);
      if (!document || document.companyId !== companyId) throw new NotFoundError("Document not found");
    }
    if (data.folderId) {
      const folder = await this.folderRepo.findById(data.folderId);
      if (!folder || folder.companyId !== companyId) throw new NotFoundError("Folder not found");
    }
    return this.repo.update(id, data);
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Document share not found");
    return this.repo.delete(id);
  }
}
