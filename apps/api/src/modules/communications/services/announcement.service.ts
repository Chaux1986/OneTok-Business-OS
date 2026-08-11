import { NotFoundError } from "@onetok/shared";
import type { AnnouncementRepository } from "../repositories/announcement.repository.js";
import type { CreateAnnouncementDtoType, UpdateAnnouncementDtoType } from "../dto/announcement.dto.js";

export class AnnouncementService {
  constructor(private readonly repo: AnnouncementRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const announcement = await this.repo.findById(id);
    if (!announcement || announcement.companyId !== companyId) throw new NotFoundError("Announcement not found");
    return announcement;
  }

  async create(data: CreateAnnouncementDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      title: data.title,
      body: data.body || null,
      audience: data.audience || null,
      publishedAt: data.publishedAt ? new Date(data.publishedAt) : null,
    });
  }

  async update(id: string, data: UpdateAnnouncementDtoType, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Announcement not found");
    return this.repo.update(id, {
      title: data.title,
      body: data.body,
      audience: data.audience,
      publishedAt: data.publishedAt ? new Date(data.publishedAt) : undefined,
    });
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Announcement not found");
    return this.repo.delete(id);
  }
}
