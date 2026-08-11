import {
  NotFoundError,
} from "@onetok/shared";

import type { SalesPerformanceRepository } from "../repositories/sales-performance.repository.js";
import type { UserRepository } from "../../auth/repositories/user.repository.js";
import type { CreateSalesPerformanceDtoType } from "../dto/sales-performance.dto.js";
import type { PaginationQuery } from "../../common/pagination.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class SalesPerformanceService {
  constructor(
    private readonly repo: SalesPerformanceRepository,
    private readonly userRepo: UserRepository,
  ) {}

  async list(companyId: string, pagination?: PaginationQuery) {
    const [data, total] = await Promise.all([
      this.repo.findByCompanyId(companyId, pagination),
      this.repo.countByCompanyId(companyId),
    ]);
    const { page = 1, limit = 25 } = pagination ?? {};
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getById(id: string, companyId: string) {
    const perf = await this.repo.findById(id);
    if (!perf || perf.companyId !== companyId) throw new NotFoundError("Sales performance record not found");
    return perf;
  }

  async listByUser(userId: string, companyId: string) {
    return this.repo.findByUserId(userId, companyId);
  }

  async create(data: CreateSalesPerformanceDtoType & { companyId: string }) {
    const user = await this.userRepo.findById(data.userId);
    if (!user || user.companyId !== data.companyId) throw new NotFoundError("User not found");
    return this.repo.create({
      companyId: data.companyId,
      userId: data.userId,
      periodStart: data.periodStart,
      periodEnd: data.periodEnd,
      totalRevenue: data.totalRevenue,
      totalOrders: data.totalOrders,
      totalQuotes: data.totalQuotes,
      convertedQuotes: data.convertedQuotes,
      newCustomers: data.newCustomers,
      avgOrderValue: data.avgOrderValue,
    });
  }

  async update(id: string, companyId: string, data: Partial<CreateSalesPerformanceDtoType>) {
    const perf = await this.repo.findById(id);
    if (!perf || perf.companyId !== companyId) throw new NotFoundError("Sales performance record not found");
    if (data.userId) {
      const user = await this.userRepo.findById(data.userId);
      if (!user || user.companyId !== companyId) throw new NotFoundError("User not found");
    }
    return this.repo.update(id, sanitizeUpdate(data, { dropEmpty: ["totalRevenue", "totalOrders", "totalQuotes", "convertedQuotes", "newCustomers", "avgOrderValue", "periodStart", "periodEnd"] }));
  }

  async delete(id: string, companyId: string) {
    const perf = await this.repo.findById(id);
    if (!perf || perf.companyId !== companyId) throw new NotFoundError("Sales performance record not found");
    await this.repo.delete(id);
  }
}
