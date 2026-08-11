import { NotFoundError } from "@onetok/shared";
import type { FeedbackRepository } from "../repositories/feedback.repository.js";
import type { CreateFeedbackDtoType, UpdateFeedbackDtoType } from "../dto/feedback.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class FeedbackService {
  constructor(private readonly repo: FeedbackRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const item = await this.repo.findById(id);
    if (!item || item.companyId !== companyId) throw new NotFoundError("Feedback not found");
    return item;
  }

  async create(data: CreateFeedbackDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      customerName: data.customerName || null,
      subject: data.subject || null,
      rating: data.rating ?? 0,
      comments: data.comments || null,
      status: data.status || "new",
    });
  }

  async update(id: string, data: UpdateFeedbackDtoType, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Feedback not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["customerName", "subject", "comments"], dropEmpty: ["rating"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Feedback not found");
    return this.repo.delete(id);
  }
}
