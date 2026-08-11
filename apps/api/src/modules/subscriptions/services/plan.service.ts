import { NotFoundError } from "@onetok/shared";
import type { SubscriptionPlanRepository } from "../repositories/plan.repository.js";
import type { CreateSubscriptionPlanDtoType } from "../dto/plan.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class SubscriptionPlanService {
  constructor(private readonly repo: SubscriptionPlanRepository) {}

  async list() {
    return this.repo.findAll();
  }

  async getById(id: string) {
    const plan = await this.repo.findById(id);
    if (!plan) throw new NotFoundError("Subscription plan not found");
    return plan;
  }

  async create(data: CreateSubscriptionPlanDtoType) {
    return this.repo.create({
      name: data.name,
      code: data.code,
      description: data.description || null,
      price: data.price || "0",
      currency: data.currency || "PGK",
      billingCycle: data.billingCycle || "monthly",
      features: data.features || null,
      isActive: data.isActive ?? true,
    });
  }

  async update(id: string, data: Record<string, unknown>) {
    const existing = await this.repo.findById(id);
    if (!existing) throw new NotFoundError("Subscription plan not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["description", "features"], dropEmpty: ["price"] }));
  }

  async delete(id: string) {
    const existing = await this.repo.findById(id);
    if (!existing) throw new NotFoundError("Subscription plan not found");
    return this.repo.delete(id);
  }
}
