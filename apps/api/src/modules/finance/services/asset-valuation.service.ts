import { NotFoundError } from "@onetok/shared";
import { db, fixedAssets } from "@onetok/db";
import { eq } from "drizzle-orm";
import type { AssetValuationRepository } from "../repositories/asset-valuation.repository.js";
import type { FixedAssetRepository } from "../repositories/fixed-asset.repository.js";
import type { CreateAssetValuationDtoType } from "../dto/asset-valuation.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class AssetValuationService {
  constructor(
    private readonly repo: AssetValuationRepository,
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
    const valuation = await this.repo.findById(id);
    if (!valuation || valuation.companyId !== companyId) throw new NotFoundError("Asset valuation not found");
    return valuation;
  }

  async create(data: CreateAssetValuationDtoType & { companyId: string }) {
    const asset = await this.assetRepo.findByIdInCompany(data.assetId, data.companyId);
    if (!asset) throw new NotFoundError("Fixed asset not found");
    return this.repo.create({
      companyId: data.companyId,
      assetId: data.assetId,
      valuationDate: data.valuationDate,
      newValue: data.newValue,
      previousValue: data.previousValue || null,
      valuationMethod: data.valuationMethod || null,
      performedBy: data.performedBy || null,
      notes: data.notes || null,
    });
  }

  async update(id: string, data: Partial<CreateAssetValuationDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Asset valuation not found");
    if (data.assetId) {
      const asset = await this.assetRepo.findByIdInCompany(data.assetId, companyId);
      if (!asset) throw new NotFoundError("Fixed asset not found");
    }
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["valuationMethod", "performedBy", "notes"], dropEmpty: ["assetId", "valuationDate", "newValue", "previousValue"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Asset valuation not found");
    return this.repo.delete(id);
  }

  async updateAssetValue(data: CreateAssetValuationDtoType & { companyId: string }) {
    const asset = await this.assetRepo.findByIdInCompany(data.assetId, data.companyId);
    if (!asset) throw new NotFoundError("Fixed asset not found");

    const valuation = await this.repo.create({
      companyId: data.companyId,
      assetId: data.assetId,
      valuationDate: data.valuationDate,
      newValue: data.newValue,
      previousValue: data.previousValue || null,
      valuationMethod: data.valuationMethod || null,
      performedBy: data.performedBy || null,
      notes: data.notes || null,
    });

    await db.update(fixedAssets).set({ currentValue: data.newValue }).where(eq(fixedAssets.id, data.assetId)).execute();

    return valuation;
  }
}
