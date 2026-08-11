import {
  NotFoundError,
} from "@onetok/shared";

import type { DiscountRepository } from "../repositories/discount.repository.js";
import type { CustomerGroupRepository } from "../repositories/customer-group.repository.js";
import type { ProductRepository } from "../../inventory/repositories/product.repository.js";
import type { CreateDiscountDtoType } from "../dto/discount.dto.js";
import type { PaginationQuery } from "../../common/pagination.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class DiscountService {
  constructor(
    private readonly repo: DiscountRepository,
    private readonly customerGroupRepo: CustomerGroupRepository,
    private readonly productRepo: ProductRepository,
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
    const discount = await this.repo.findById(id);
    if (!discount || discount.companyId !== companyId) throw new NotFoundError("Discount not found");
    return discount;
  }

  private async assertRefsInCompany(data: { customerGroupId?: string | null; productId?: string | null }, companyId: string) {
    if (data.customerGroupId) {
      const group = await this.customerGroupRepo.findById(data.customerGroupId);
      if (!group || group.companyId !== companyId) throw new NotFoundError("Customer group not found");
    }
    if (data.productId) {
      const product = await this.productRepo.findById(data.productId);
      if (!product || product.companyId !== companyId) throw new NotFoundError("Product not found");
    }
  }

  async create(data: CreateDiscountDtoType & { companyId: string; createdBy: string }) {
    await this.assertRefsInCompany(data, data.companyId);
    return this.repo.create({
      companyId: data.companyId,
      name: data.name,
      description: data.description || null,
      discountType: data.discountType,
      value: data.value,
      appliesTo: data.appliesTo,
      customerGroupId: data.customerGroupId || null,
      productId: data.productId || null,
      minQuantity: data.minQuantity || null,
      maxDiscount: data.maxDiscount || null,
      isActive: data.isActive,
      startDate: data.startDate || null,
      endDate: data.endDate || null,
      priority: data.priority,
      createdBy: data.createdBy,
    });
  }

  async update(id: string, companyId: string, data: Partial<CreateDiscountDtoType>) {
    const discount = await this.repo.findById(id);
    if (!discount || discount.companyId !== companyId) throw new NotFoundError("Discount not found");
    await this.assertRefsInCompany({
      customerGroupId: data.customerGroupId !== undefined ? data.customerGroupId : discount.customerGroupId,
      productId: data.productId !== undefined ? data.productId : discount.productId,
    }, companyId);
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["description"], dropEmpty: ["value", "minQuantity", "maxDiscount", "startDate", "endDate"] }));
  }

  async delete(id: string, companyId: string) {
    const discount = await this.repo.findById(id);
    if (!discount || discount.companyId !== companyId) throw new NotFoundError("Discount not found");
    await this.repo.delete(id);
  }
}
