import { NotFoundError } from "@onetok/shared";
import type { DocumentVersionRepository } from "../repositories/version.repository.js";
import type { DocumentRepository } from "../repositories/document.repository.js";
import type { CreateDocumentVersionDtoType } from "../dto/version.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class DocumentVersionService {
  constructor(
    private readonly repo: DocumentVersionRepository,
    private readonly documentRepo: DocumentRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByDocument(documentId: string, companyId: string) {
    return this.repo.findByDocumentIdInCompany(documentId, companyId);
  }

  async getById(id: string, companyId: string) {
    const version = await this.repo.findByIdInCompany(id, companyId);
    if (!version) throw new NotFoundError("Document version not found");
    return version;
  }

  async create(data: CreateDocumentVersionDtoType & { companyId: string }) {
    const document = await this.documentRepo.findById(data.documentId ?? "");
    if (!document || document.companyId !== data.companyId) throw new NotFoundError("Document not found");
    return this.repo.create({
      companyId: data.companyId,
      documentId: data.documentId,
      versionNumber: data.versionNumber,
      storageKey: data.storageKey || null,
      fileSize: data.fileSize || null,
      uploadedBy: data.uploadedBy || null,
      notes: data.notes || null,
    });
  }

  async update(id: string, data: Partial<CreateDocumentVersionDtoType>, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Document version not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["storageKey", "uploadedBy", "notes"], dropEmpty: ["versionNumber", "fileSize"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Document version not found");
    return this.repo.delete(id);
  }
}
