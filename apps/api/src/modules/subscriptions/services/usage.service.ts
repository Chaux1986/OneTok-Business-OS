import { NotFoundError } from "@onetok/shared";
import type { UsageRecordRepository } from "../repositories/usage.repository.js";
import type { CreateUsageRecordDtoType } from "../dto/usage.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class UsageRecordService {
  constructor(private readonly repo: UsageRecordRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listBySubscription(subscriptionId: string, companyId: string) {
    return this.repo.findBySubscriptionIdInCompany(subscriptionId, companyId);
  }

  async getById(id: string, companyId: string) {
    const usage = await this.repo.findById(id);
    if (!usage || usage.companyId !== companyId) throw new NotFoundError("Usage record not found");
    return usage;
  }

  async create(data: CreateUsageRecordDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      subscriptionId: data.subscriptionId || null,
      metric: data.metric,
      quantity: data.quantity || "0",
      period: data.period || null,
      recordedAt: data.recordedAt ? new Date(data.recordedAt) : null,
    });
  }

  async update(id: string, data: Record<string, unknown>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Usage record not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["subscriptionId", "period"], dropEmpty: ["quantity", "recordedAt"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Usage record not found");
    return this.repo.delete(id);
  }
}
