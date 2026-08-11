import {
  NotFoundError,
} from "@onetok/shared";

import type { CustomerPricingRepository } from "../repositories/customer-pricing.repository.js";
import type { CustomerRepository } from "../repositories/customer.repository.js";
import type { ProductRepository } from "../../inventory/repositories/product.repository.js";
import type { CreateCustomerPriceDtoType } from "../dto/customer-pricing.dto.js";
import type { PaginationQuery } from "../../common/pagination.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class CustomerPricingService {
  constructor(
    private readonly repo: CustomerPricingRepository,
    private readonly customerRepo: CustomerRepository,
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
    const price = await this.repo.findById(id);
    if (!price || price.companyId !== companyId) throw new NotFoundError("Customer price not found");
    return price;
  }

  async listByCustomer(customerId: string, companyId: string) {
    return this.repo.findByCustomerId(customerId, companyId);
  }

  private async assertRefsInCompany(data: { customerId: string; productId: string }, companyId: string) {
    const customer = await this.customerRepo.findById(data.customerId);
    if (!customer || customer.companyId !== companyId) throw new NotFoundError("Customer not found");
    const product = await this.productRepo.findById(data.productId);
    if (!product || product.companyId !== companyId) throw new NotFoundError("Product not found");
  }

  async create(data: CreateCustomerPriceDtoType & { companyId: string; createdBy: string }) {
    await this.assertRefsInCompany(data, data.companyId);
    return this.repo.create({
      companyId: data.companyId,
      customerId: data.customerId,
      productId: data.productId,
      unitPrice: data.unitPrice,
      currency: data.currency,
      minQuantity: data.minQuantity,
      createdBy: data.createdBy,
    });
  }

  async update(id: string, companyId: string, data: Partial<CreateCustomerPriceDtoType>) {
    const price = await this.repo.findById(id);
    if (!price || price.companyId !== companyId) throw new NotFoundError("Customer price not found");
    if (data.customerId || data.productId) {
      await this.assertRefsInCompany(
        { customerId: data.customerId ?? price.customerId, productId: data.productId ?? price.productId },
        companyId,
      );
    }
    return this.repo.update(id, sanitizeUpdate(data, { dropEmpty: ["unitPrice", "minQuantity"] }));
  }

  async delete(id: string, companyId: string) {
    const price = await this.repo.findById(id);
    if (!price || price.companyId !== companyId) throw new NotFoundError("Customer price not found");
    await this.repo.delete(id);
  }
}
