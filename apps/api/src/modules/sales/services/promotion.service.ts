import {
  NotFoundError,
  BadRequestError,
  ConflictError,
} from "@onetok/shared";

import type { PromotionRepository } from "../repositories/promotion.repository.js";
import type { CreatePromotionDtoType } from "../dto/promotion.dto.js";
import type { PaginationQuery } from "../../common/pagination.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class PromotionService {
  constructor(private readonly repo: PromotionRepository) {}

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
    const promo = await this.repo.findById(id);
    if (!promo || promo.companyId !== companyId) throw new NotFoundError("Promotion not found");
    return promo;
  }

  async create(data: CreatePromotionDtoType & { companyId: string; createdBy: string }) {
    const existing = await this.repo.findByCode(data.companyId, data.code);
    if (existing) throw new ConflictError("Promotion code already exists");
    return this.repo.create({
      companyId: data.companyId,
      code: data.code,
      name: data.name,
      description: data.description || null,
      type: data.type,
      value: data.value,
      minOrderAmount: data.minOrderAmount || null,
      maxDiscount: data.maxDiscount || null,
      appliesTo: data.appliesTo,
      startDate: data.startDate,
      endDate: data.endDate,
      usageLimit: data.usageLimit || null,
      isActive: data.isActive,
      createdBy: data.createdBy,
    });
  }

  async update(id: string, companyId: string, data: Partial<CreatePromotionDtoType>) {
    const promo = await this.repo.findById(id);
    if (!promo || promo.companyId !== companyId) throw new NotFoundError("Promotion not found");
    if (data.code) {
      const dup = await this.repo.findByCode(companyId, data.code);
      if (dup && dup.id !== id) throw new ConflictError("Promotion code already exists");
    }
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["description"], dropEmpty: ["value", "minOrderAmount", "maxDiscount", "usageLimit", "startDate", "endDate"] }));
  }

  async delete(id: string, companyId: string) {
    const promo = await this.repo.findById(id);
    if (!promo || promo.companyId !== companyId) throw new NotFoundError("Promotion not found");
    await this.repo.delete(id);
  }
}
