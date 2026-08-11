import { NotFoundError } from "@onetok/shared";
import type { AssetCategoryRepository } from "../repositories/asset-category.repository.js";
import type { CreateAssetCategoryDtoType } from "../dto/asset-category.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class AssetCategoryService {
  constructor(private readonly repo: AssetCategoryRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const category = await this.repo.findById(id);
    if (!category || category.companyId !== companyId) throw new NotFoundError("Asset category not found");
    return category;
  }

  async create(data: CreateAssetCategoryDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      name: data.name,
      description: data.description || null,
      depreciationMethod: data.depreciationMethod || null,
      usefulLifeMonths: data.usefulLifeMonths || null,
      isActive: data.isActive ?? true,
    });
  }

  async update(id: string, data: Partial<CreateAssetCategoryDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Asset category not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["description", "depreciationMethod", "usefulLifeMonths"], dropEmpty: ["name"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Asset category not found");
    return this.repo.delete(id);
  }
}
