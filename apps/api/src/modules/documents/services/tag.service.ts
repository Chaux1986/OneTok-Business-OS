import { NotFoundError } from "@onetok/shared";
import type { DocumentTagRepository } from "../repositories/tag.repository.js";
import type { CreateDocumentTagDtoType } from "../dto/tag.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class DocumentTagService {
  constructor(private readonly repo: DocumentTagRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const tag = await this.repo.findById(id);
    if (!tag || tag.companyId !== companyId) throw new NotFoundError("Document tag not found");
    return tag;
  }

  async create(data: CreateDocumentTagDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      name: data.name,
      color: data.color || null,
      isActive: data.isActive ?? true,
    });
  }

  async update(id: string, data: Partial<CreateDocumentTagDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Document tag not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["color"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Document tag not found");
    return this.repo.delete(id);
  }
}
