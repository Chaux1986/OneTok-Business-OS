import { NotFoundError } from "@onetok/shared";
import type { WarehouseRepository } from "../repositories/product.repository.js";
import type { CreateWarehouseDtoType, UpdateWarehouseDtoType } from "../dto/inventory.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class WarehouseService {
  constructor(private readonly repo: WarehouseRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async create(data: CreateWarehouseDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      name: data.name,
      code: data.code,
      address: data.address || null,
    });
  }

  async update(id: string, data: UpdateWarehouseDtoType, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Warehouse not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["address"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Warehouse not found");
    await this.repo.delete(id);
  }
}
