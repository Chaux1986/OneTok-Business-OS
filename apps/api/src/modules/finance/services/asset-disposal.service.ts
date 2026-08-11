import { NotFoundError } from "@onetok/shared";
import { subDecimal, isPositive } from "../../accounting/money.js";
import type { AssetDisposalRepository } from "../repositories/asset-disposal.repository.js";
import type { FixedAssetRepository } from "../repositories/fixed-asset.repository.js";
import type { CreateAssetDisposalDtoType } from "../dto/asset-disposal.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class AssetDisposalService {
  constructor(
    private readonly repo: AssetDisposalRepository,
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
    const disposal = await this.repo.findById(id);
    if (!disposal || disposal.companyId !== companyId) throw new NotFoundError("Asset disposal not found");
    return disposal;
  }

  async create(data: CreateAssetDisposalDtoType & { companyId: string }) {
    const asset = await this.assetRepo.findByIdInCompany(data.assetId, data.companyId);
    if (!asset) throw new NotFoundError("Fixed asset not found");
    return this.repo.create({
      companyId: data.companyId,
      assetId: data.assetId,
      disposalDate: data.disposalDate,
      disposalMethod: data.disposalMethod,
      proceeds: data.proceeds || "0",
      cost: data.cost || "0",
      reason: data.reason || null,
      notes: data.notes || null,
    });
  }

  async update(id: string, data: Partial<CreateAssetDisposalDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Asset disposal not found");
    if (data.assetId) {
      const asset = await this.assetRepo.findByIdInCompany(data.assetId, companyId);
      if (!asset) throw new NotFoundError("Fixed asset not found");
    }
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["reason", "notes"], dropEmpty: ["assetId", "disposalDate", "disposalMethod", "proceeds", "cost"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Asset disposal not found");
    return this.repo.delete(id);
  }

  async computeGainLoss(id: string, companyId: string) {
    const disposal = await this.repo.findById(id);
    if (!disposal || disposal.companyId !== companyId) throw new NotFoundError("Asset disposal not found");
    const asset = await this.assetRepo.findById(disposal.assetId);
    if (!asset) throw new NotFoundError("Fixed asset not found");
    const proceeds = disposal.proceeds || "0";
    const currentValue = asset.currentValue || "0";
    const gainLoss = subDecimal(proceeds, currentValue);
    return {
      proceeds,
      currentValue,
      gainLoss,
      type: isPositive(gainLoss) ? "gain" : "loss",
    };
  }
}
