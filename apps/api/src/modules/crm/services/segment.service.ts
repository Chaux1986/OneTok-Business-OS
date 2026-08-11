import { NotFoundError } from "@onetok/shared";
import type { SegmentRepository } from "../repositories/segment.repository.js";
import type { CreateSegmentDtoType } from "../dto/segment.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class SegmentService {
  constructor(private readonly repo: SegmentRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const segment = await this.repo.findById(id);
    if (!segment || segment.companyId !== companyId) throw new NotFoundError("Segment not found");
    return segment;
  }

  async create(data: CreateSegmentDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      name: data.name,
      description: data.description || null,
      criteria: data.criteria || null,
      isActive: data.isActive ?? true,
    });
  }

  async update(id: string, data: Partial<CreateSegmentDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Segment not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["description", "criteria"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Segment not found");
    return this.repo.delete(id);
  }
}
