import { NotFoundError } from "@onetok/shared";
import type { PerformanceReviewRepository } from "../repositories/performance-review.repository.js";
import type { CreatePerformanceReviewDtoType } from "../dto/performance-review.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class PerformanceReviewService {
  constructor(private readonly repo: PerformanceReviewRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByEmployee(employeeId: string, companyId: string) {
    return this.repo.findByEmployeeId(employeeId, companyId);
  }

  async create(data: CreatePerformanceReviewDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      employeeId: data.employeeId,
      reviewerId: data.reviewerId || null,
      reviewPeriod: data.reviewPeriod,
      reviewYear: data.reviewYear,
      rating: data.rating || null,
      strengths: data.strengths || null,
      areasForImprovement: data.areasForImprovement || null,
      goals: data.goals || null,
      comments: data.comments || null,
      reviewDate: data.reviewDate || null,
    });
  }

  async update(id: string, data: Partial<CreatePerformanceReviewDtoType>, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Performance review not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["reviewerId", "reviewPeriod", "reviewYear", "strengths", "areasForImprovement", "goals", "comments", "reviewDate"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findByIdInCompany(id, companyId);
    if (!existing) throw new NotFoundError("Performance review not found");
    return this.repo.delete(id);
  }
}
