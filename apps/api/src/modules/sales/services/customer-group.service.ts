import {
  NotFoundError,
} from "@onetok/shared";

import type { CustomerGroupRepository } from "../repositories/customer-group.repository.js";
import type { CreateCustomerGroupDtoType, UpdateCustomerGroupDtoType } from "../dto/customer-group.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class CustomerGroupService {
  constructor(private readonly repo: CustomerGroupRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const group = await this.repo.findById(id);
    if (!group || group.companyId !== companyId) throw new NotFoundError("Customer group not found");
    return group;
  }

  async create(data: CreateCustomerGroupDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      name: data.name,
      description: data.description || null,
      color: data.color || "blue",
    });
  }

  async update(id: string, data: UpdateCustomerGroupDtoType, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Customer group not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["description"], dropEmpty: ["color"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Customer group not found");
    await this.repo.delete(id);
  }
}
