import {
  ConflictError,
  NotFoundError,
  BadRequestError,
} from "@onetok/shared";

import type { CustomerRepository } from "../repositories/customer.repository.js";
import type { CreateCustomerDtoType } from "../dto/customer.dto.js";
import type { PaginationQuery } from "../../common/pagination.js";
import { sanitizeUpdate } from "../../common/sanitize.js";


export class CustomerService {
  constructor(private readonly repo: CustomerRepository) {}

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
    const customer = await this.repo.findById(id);
    if (!customer || customer.companyId !== companyId) {
      throw new NotFoundError("Customer not found");
    }
    return customer;
  }

  async create(data: CreateCustomerDtoType & { companyId: string }) {
    const existing = await this.repo.findByCodeAndCompany(data.code, data.companyId);
    if (existing) throw new ConflictError("Customer code already exists");
    return this.repo.create({
      companyId: data.companyId,
      code: data.code,
      name: data.name,
      email: data.email || null,
      phone: data.phone || null,
      address: data.address || null,
      taxNumber: data.taxNumber || null,
      creditLimit: data.creditLimit || "0",
      notes: data.notes || null,
    });
  }

  async update(id: string, data: Record<string, unknown>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Customer not found");
    if (data.code) {
      const dup = await this.repo.findByCodeAndCompany(data.code as string, companyId);
      if (dup && dup.id !== id) throw new ConflictError("Customer code already exists");
    }
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["email", "phone", "address", "taxNumber", "notes"], dropEmpty: ["creditLimit"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Customer not found");
    await this.repo.delete(id);
  }
}
