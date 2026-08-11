import { ConflictError, NotFoundError } from "@onetok/shared";
import type { SupplierRepository } from "../repositories/supplier.repository.js";
import type { CreateSupplierDtoType, UpdateSupplierDtoType } from "../dto/supplier.dto.js";
import type { PaginationQuery } from "../../common/pagination.js";
import { sanitizeUpdate } from "../../common/sanitize.js";


export class SupplierService {
  constructor(private readonly repo: SupplierRepository) {}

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
    const supplier = await this.repo.findById(id);
    if (!supplier || supplier.companyId !== companyId) throw new NotFoundError("Supplier not found");
    return supplier;
  }

  async create(data: CreateSupplierDtoType & { companyId: string }) {
    const existing = await this.repo.findByCodeAndCompany(data.code, data.companyId);
    if (existing) throw new ConflictError("Supplier code already exists");
    return this.repo.create({
      companyId: data.companyId,
      code: data.code,
      name: data.name,
      email: data.email || null,
      phone: data.phone || null,
      address: data.address || null,
      taxNumber: data.taxNumber || null,
      bankAccount: data.bankAccount || null,
      notes: data.notes || null,
    });
  }

  async update(id: string, data: UpdateSupplierDtoType, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Supplier not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["email", "phone", "address", "taxNumber", "bankAccount", "notes"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Supplier not found");
    await this.repo.delete(id);
  }
}
