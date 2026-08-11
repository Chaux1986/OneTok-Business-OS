import {
  NotFoundError,
  BadRequestError,
} from "@onetok/shared";

import type { SalesTargetRepository } from "../repositories/sales-target.repository.js";
import type { UserRepository } from "../../auth/repositories/user.repository.js";
import type { CreateSalesTargetDtoType, UpdateSalesTargetDtoType } from "../dto/sales-target.dto.js";
import type { PaginationQuery } from "../../common/pagination.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class SalesTargetService {
  constructor(
    private readonly repo: SalesTargetRepository,
    private readonly userRepo: UserRepository,
  ) {}

  async list(companyId: string, pagination?: PaginationQuery) {
    const [data, total] = await Promise.all([
      this.repo.findByCompanyId(companyId, pagination),
      this.repo.countByCompanyId(companyId, pagination),
    ]);
    const { page = 1, limit = 25 } = pagination ?? {};
    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getById(id: string, companyId: string) {
    const target = await this.repo.findById(id);
    if (!target || target.companyId !== companyId) throw new NotFoundError("Sales target not found");
    return target;
  }

  async create(data: CreateSalesTargetDtoType & { companyId: string; createdBy: string }) {
    if (data.assignedTo) {
      const assignee = await this.userRepo.findById(data.assignedTo);
      if (!assignee || assignee.companyId !== data.companyId) throw new NotFoundError("Assigned user not found");
    }
    return this.repo.create({
      companyId: data.companyId,
      assignedTo: data.assignedTo || null,
      name: data.name,
      periodType: data.periodType,
      periodStart: data.periodStart,
      periodEnd: data.periodEnd,
      targetRevenue: data.targetRevenue,
      targetOrders: data.targetOrders,
      targetNewCustomers: data.targetNewCustomers,
      notes: data.notes || null,
      createdBy: data.createdBy,
    });
  }

  async update(id: string, companyId: string, data: UpdateSalesTargetDtoType) {
    const target = await this.repo.findById(id);
    if (!target || target.companyId !== companyId) throw new NotFoundError("Sales target not found");
    if (data.status && !["active", "completed", "cancelled"].includes(data.status)) {
      throw new BadRequestError("Invalid sales target status");
    }
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["notes"], dropEmpty: ["actualRevenue", "actualOrders", "actualNewCustomers"] }));
  }

  async delete(id: string, companyId: string) {
    const target = await this.repo.findById(id);
    if (!target || target.companyId !== companyId) throw new NotFoundError("Sales target not found");
    await this.repo.delete(id);
  }
}
