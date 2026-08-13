import { NotFoundError } from "@onetok/shared";
import type { SubscriptionRepository } from "../repositories/subscription.repository.js";
import type { CreateSubscriptionDtoType } from "../dto/subscription.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class SubscriptionService {
  constructor(private readonly repo: SubscriptionRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByPlan(planId: string, companyId: string) {
    return this.repo.findByPlanIdInCompany(planId, companyId);
  }

  async getById(id: string, companyId: string) {
    const subscription = await this.repo.findById(id);
    if (!subscription || subscription.companyId !== companyId) throw new NotFoundError("Subscription not found");
    return subscription;
  }

  async create(data: CreateSubscriptionDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      planId: data.planId || null,
      status: data.status || "active",
      startDate: data.startDate ? new Date(data.startDate) : null,
      renewDate: data.renewDate ? new Date(data.renewDate) : null,
      cancelDate: data.cancelDate ? new Date(data.cancelDate) : null,
    });
  }

  async update(id: string, data: Record<string, unknown>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Subscription not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["planId"], dropEmpty: ["startDate", "renewDate", "cancelDate"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Subscription not found");
    return this.repo.delete(id);
  }
}
