import { NotFoundError } from "@onetok/shared";
import type { AssetTransferRepository } from "../repositories/asset-transfer.repository.js";
import type { FixedAssetRepository } from "../repositories/fixed-asset.repository.js";
import type { CreateAssetTransferDtoType } from "../dto/asset-transfer.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class AssetTransferService {
  constructor(
    private readonly repo: AssetTransferRepository,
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
    const transfer = await this.repo.findById(id);
    if (!transfer || transfer.companyId !== companyId) throw new NotFoundError("Asset transfer not found");
    return transfer;
  }

  async create(data: CreateAssetTransferDtoType & { companyId: string }) {
    const asset = await this.assetRepo.findByIdInCompany(data.assetId, data.companyId);
    if (!asset) throw new NotFoundError("Fixed asset not found");
    return this.repo.create({
      companyId: data.companyId,
      assetId: data.assetId,
      toLocation: data.toLocation,
      fromLocation: data.fromLocation || null,
      fromDepartment: data.fromDepartment || null,
      toDepartment: data.toDepartment || null,
      transferDate: data.transferDate,
      reason: data.reason || null,
      authorizedBy: data.authorizedBy || null,
      notes: data.notes || null,
    });
  }

  async update(id: string, data: Partial<CreateAssetTransferDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Asset transfer not found");
    if (data.assetId) {
      const asset = await this.assetRepo.findByIdInCompany(data.assetId, companyId);
      if (!asset) throw new NotFoundError("Fixed asset not found");
    }
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["fromLocation", "fromDepartment", "toDepartment", "reason", "authorizedBy", "notes"], dropEmpty: ["assetId", "toLocation", "transferDate"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Asset transfer not found");
    return this.repo.delete(id);
  }
}
