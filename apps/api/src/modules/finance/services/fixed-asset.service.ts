import { NotFoundError } from "@onetok/shared";
import { db, fixedAssets, depreciationSchedules } from "@onetok/db";
import { eq } from "drizzle-orm";
import {
  addDecimal,
  divDecimal,
  gtDecimal,
  minDecimal,
  mulDecimal,
  subDecimal,
} from "../../accounting/money.js";
import type { FixedAssetRepository } from "../repositories/fixed-asset.repository.js";
import type { DepreciationScheduleRepository } from "../repositories/depreciation-schedule.repository.js";
import type { CreateFixedAssetDtoType } from "../dto/fixed-asset.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";


export function calcMonthlyDepreciation(asset: {
  purchaseCost: string;
  residualValue: string;
  usefulLifeMonths: string;
  depreciationMethod: string;
  currentValue: string;
}): string {
  const cost = asset.purchaseCost;
  const residual = asset.residualValue;
  const life = asset.usefulLifeMonths;
  const current = asset.currentValue;

  if (life === "0") return "0";

  const remaining = subDecimal(current, residual);
  if (!gtDecimal(remaining, "0")) return "0";

  let monthly: string;
  if (asset.depreciationMethod === "straight_line") {
    monthly = divDecimal(subDecimal(cost, residual), life);
  } else if (asset.depreciationMethod === "declining" || asset.depreciationMethod === "declining_balance") {
    monthly = divDecimal(mulDecimal("2", current), life);
  } else {
    return "0";
  }

  return minDecimal(monthly, remaining);
}


export class FixedAssetService {
  constructor(
    private readonly repo: FixedAssetRepository,
    private readonly scheduleRepo: DepreciationScheduleRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const asset = await this.repo.findById(id);
    if (!asset || asset.companyId !== companyId) throw new NotFoundError("Fixed asset not found");
    const schedule = await this.scheduleRepo.findByAssetId(id);
    return { ...asset, schedule };
  }

  async create(data: CreateFixedAssetDtoType & { companyId: string }) {
    const asset = await this.repo.create({
      companyId: data.companyId,
      code: data.code,
      name: data.name,
      description: data.description || null,
      category: data.category || null,
      purchaseDate: data.purchaseDate,
      purchaseCost: data.purchaseCost || "0",
      residualValue: data.residualValue || "0",
      usefulLifeMonths: data.usefulLifeMonths || "60",
      depreciationMethod: data.depreciationMethod || "straight_line",
      currentValue: data.purchaseCost || "0",
      accumulatedDepreciation: "0",
      location: data.location || null,
      serialNumber: data.serialNumber || null,
      notes: data.notes || null,
    });
    return asset;
  }

  async update(id: string, data: Partial<CreateFixedAssetDtoType>, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Fixed asset not found");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["description", "category", "location", "serialNumber", "notes"], dropEmpty: ["code", "name", "purchaseDate", "purchaseCost", "residualValue", "usefulLifeMonths", "depreciationMethod"] }));
  }

  private async applyDepreciation(
    assetId: string,
    companyId: string,
    periodDate: string,
    requestedAmount: string,
  ) {
    return db.transaction(async (tx) => {
      const fresh = (await tx.select().from(fixedAssets).where(eq(fixedAssets.id, assetId)).limit(1))[0];
      if (!fresh) return null;

      const remaining = subDecimal(fresh.currentValue, fresh.residualValue);
      if (!gtDecimal(remaining, "0")) return fresh;

      const amount = minDecimal(requestedAmount, remaining);
      const newValue = subDecimal(fresh.currentValue, amount);
      const newAccumulated = addDecimal(fresh.accumulatedDepreciation, amount);

      const inserted = await tx
        .insert(depreciationSchedules)
        .values({
          companyId,
          assetId,
          periodDate,
          amount,
          runningAccumulated: newAccumulated,
          status: "posted",
        })
        .onConflictDoNothing({
          target: [depreciationSchedules.assetId, depreciationSchedules.periodDate],
        })
        .returning();

      if (inserted.length === 0) return fresh;

      const [updated] = await tx
        .update(fixedAssets)
        .set({ currentValue: newValue, accumulatedDepreciation: newAccumulated })
        .where(eq(fixedAssets.id, assetId))
        .returning();
      return updated;
    });
  }

  async depreciate(id: string, companyId: string, depreciationAmount: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Fixed asset not found");
    const periodDate = new Date().toISOString().split("T")[0];
    return this.applyDepreciation(id, companyId, periodDate, depreciationAmount);
  }

  async runDepreciation(companyId: string, asOfDate: string) {
    const assets = await this.repo.findByCompanyId(companyId);
    const active = assets.filter((a) => a.status === "active");
    const results: Array<{ assetId: string; name: string; amount: string }> = [];

    for (const asset of active) {
      const amount = calcMonthlyDepreciation(asset);
      if (!gtDecimal(amount, "0")) continue;

      const updated = await this.applyDepreciation(asset.id, companyId, asOfDate, amount);
      if (!updated) continue;

      results.push({ assetId: asset.id, name: asset.name, amount });
    }

    return results;
  }

  async getSchedule(assetId: string, companyId: string) {
    const asset = await this.repo.findById(assetId);
    if (!asset || asset.companyId !== companyId) throw new NotFoundError("Fixed asset not found");
    return this.scheduleRepo.findByAssetId(assetId);
  }
}
