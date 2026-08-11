import { NotFoundError } from "@onetok/shared";
import type { AssetMaintenanceRepository } from "../repositories/asset-maintenance.repository.js";
import type { FixedAssetRepository } from "../repositories/fixed-asset.repository.js";
import type { CreateAssetMaintenanceDtoType } from "../dto/asset-maintenance.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class AssetMaintenanceService {
  constructor(
    private readonly repo: AssetMaintenanceRepository,
    private readonly assetRepo: FixedAssetRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async listByAsset(assetId: string, companyId: string) {
    const asset = await this.assetRepo.findByIdInCompany(assetId, companyId);
    if (!asset) throw new NotFoundError("Fixed asset not found");
    return this.repo.findByAssetId(assetId);
  }

  async getById(id: string, companyId: string) {
    const record = await this.repo.findById(id);
    if (!record || record.companyId !== companyId) throw new NotFoundError("Asset maintenance not found");
    return record;
  }

  async create(data: CreateAssetMaintenanceDtoType & { companyId: string }) {
    const asset = await this.assetRepo.findByIdInCompany(data.assetId, data.companyId);
    if (!asset) throw new NotFoundError("Fixed asset not found");
    return this.repo.create({
      companyId: data.companyId,
      assetId: data.assetId,
      maintenanceDate: data.maintenanceDate,
      maintenanceType: data.maintenanceType,
      description: data.description || null,
      cost: data.cost || "0",
      provider: data.provider || null,
      notes: data.notes || null,
      nextMaintenanceDate: data.nextMaintenanceDate || null,
    });
  }

  async update(id: string, data: Partial<CreateAssetMaintenanceDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Asset maintenance not found");
    if (data.assetId) {
      const asset = await this.assetRepo.findByIdInCompany(data.assetId, companyId);
      if (!asset) throw new NotFoundError("Fixed asset not found");
    }
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["description", "provider", "notes", "nextMaintenanceDate"], dropEmpty: ["assetId", "maintenanceDate", "maintenanceType", "cost"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Asset maintenance not found");
    return this.repo.delete(id);
  }
}
