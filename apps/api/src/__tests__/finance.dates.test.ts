import { describe, expect, test } from "bun:test";
import { FixedAssetService } from "../modules/finance/services/fixed-asset.service.js";
import { AssetDisposalService } from "../modules/finance/services/asset-disposal.service.js";
import { AssetMaintenanceService } from "../modules/finance/services/asset-maintenance.service.js";
import { AssetTransferService } from "../modules/finance/services/asset-transfer.service.js";
import { AssetValuationService } from "../modules/finance/services/asset-valuation.service.js";
import { AssetCategoryService } from "../modules/finance/services/asset-category.service.js";
import { CreateFixedAssetDto } from "../modules/finance/dto/fixed-asset.dto.js";
import { CreateAssetDisposalDto } from "../modules/finance/dto/asset-disposal.dto.js";
import { CreateAssetMaintenanceDto } from "../modules/finance/dto/asset-maintenance.dto.js";
import { CreateAssetTransferDto } from "../modules/finance/dto/asset-transfer.dto.js";
import { CreateAssetValuationDto } from "../modules/finance/dto/asset-valuation.dto.js";
import { CreateAssetCategoryDto } from "../modules/finance/dto/asset-category.dto.js";
import { CreateTaxReturnDto } from "../modules/finance/dto/tax.dto.js";
import { parsePartial } from "../modules/common/partial-parse.js";

const COMPANY = "c1";
const ASSET_ID = "11111111-1111-4111-8111-111111111111";

function updateRecorder(rows: Array<{ id: string; companyId: string }>) {
  const received: { id: string; data: Record<string, unknown> }[] = [];
  const repo = {
    findById: async (id: string) => rows.find((r) => r.id === id) ?? null,
    create: async (data: unknown) => data,
    update: async (id: string, data: Record<string, unknown>) => {
      received.push({ id, data });
      return data;
    },
    findByIdInCompany: async (id: string) => rows.find((r) => r.id === id) ?? null,
  };
  return { received, repo };
}

describe("finance empty-string handling", () => {
  test("fixed asset update normalizes empty text and drops empty money/date", async () => {
    const { repo, received } = updateRecorder([{ id: "fa1", companyId: COMPANY }]);
    await new FixedAssetService(repo as never, repo as never).update(
      "fa1",
      { description: "", category: "", location: "", serialNumber: "", purchaseCost: "", purchaseDate: "" },
      COMPANY,
    );
    expect(received[0].data.description).toBeNull();
    expect(received[0].data.category).toBeNull();
    expect(received[0].data.location).toBeNull();
    expect(received[0].data.serialNumber).toBeNull();
    expect(received[0].data.purchaseCost).toBeUndefined();
    expect(received[0].data.purchaseDate).toBeUndefined();
  });

  test("asset disposal update normalizes empty text and drops empty money/date", async () => {
    const { repo, received } = updateRecorder([{ id: "d1", companyId: COMPANY }]);
    await new AssetDisposalService(repo as never, repo as never).update(
      "d1",
      { reason: "", notes: "", proceeds: "", cost: "", disposalDate: "" },
      COMPANY,
    );
    expect(received[0].data.reason).toBeNull();
    expect(received[0].data.notes).toBeNull();
    expect(received[0].data.proceeds).toBeUndefined();
    expect(received[0].data.cost).toBeUndefined();
    expect(received[0].data.disposalDate).toBeUndefined();
  });

  test("asset maintenance update normalizes empty text/date and drops empty money", async () => {
    const { repo, received } = updateRecorder([{ id: "m1", companyId: COMPANY }]);
    await new AssetMaintenanceService(repo as never, repo as never).update(
      "m1",
      { description: "", provider: "", notes: "", nextMaintenanceDate: "", cost: "", maintenanceDate: "" },
      COMPANY,
    );
    expect(received[0].data.description).toBeNull();
    expect(received[0].data.provider).toBeNull();
    expect(received[0].data.notes).toBeNull();
    expect(received[0].data.nextMaintenanceDate).toBeNull();
    expect(received[0].data.cost).toBeUndefined();
    expect(received[0].data.maintenanceDate).toBeUndefined();
  });

  test("asset maintenance create normalizes an empty next maintenance date", async () => {
    const { repo } = updateRecorder([{ id: ASSET_ID, companyId: COMPANY }]);
    const created = (await new AssetMaintenanceService(repo as never, repo as never).create({
      companyId: COMPANY,
      assetId: ASSET_ID,
      maintenanceDate: "2025-01-01",
      maintenanceType: "repair",
      description: "",
      cost: "0",
      nextMaintenanceDate: "",
    })) as Record<string, unknown>;
    expect(created.nextMaintenanceDate).toBeNull();
    expect(created.description).toBeNull();
  });

  test("asset transfer update normalizes empty text and drops empty date", async () => {
    const { repo, received } = updateRecorder([{ id: "t1", companyId: COMPANY }]);
    await new AssetTransferService(repo as never, repo as never).update(
      "t1",
      { fromLocation: "", fromDepartment: "", toDepartment: "", reason: "", authorizedBy: "", notes: "", transferDate: "" },
      COMPANY,
    );
    expect(received[0].data.fromLocation).toBeNull();
    expect(received[0].data.fromDepartment).toBeNull();
    expect(received[0].data.reason).toBeNull();
    expect(received[0].data.authorizedBy).toBeNull();
    expect(received[0].data.notes).toBeNull();
    expect(received[0].data.transferDate).toBeUndefined();
  });

  test("asset valuation update normalizes empty text and drops empty money/date", async () => {
    const { repo, received } = updateRecorder([{ id: "v1", companyId: COMPANY }]);
    await new AssetValuationService(repo as never, repo as never).update(
      "v1",
      { valuationMethod: "", performedBy: "", notes: "", newValue: "", previousValue: "", valuationDate: "" },
      COMPANY,
    );
    expect(received[0].data.valuationMethod).toBeNull();
    expect(received[0].data.performedBy).toBeNull();
    expect(received[0].data.notes).toBeNull();
    expect(received[0].data.newValue).toBeUndefined();
    expect(received[0].data.previousValue).toBeUndefined();
    expect(received[0].data.valuationDate).toBeUndefined();
  });

  test("asset category update normalizes empty text/life and drops empty name", async () => {
    const { repo, received } = updateRecorder([{ id: "ac1", companyId: COMPANY }]);
    await new AssetCategoryService(repo as never).update("ac1", { description: "", depreciationMethod: "", usefulLifeMonths: "", name: "" }, COMPANY);
    expect(received[0].data.description).toBeNull();
    expect(received[0].data.depreciationMethod).toBeNull();
    expect(received[0].data.usefulLifeMonths).toBeNull();
    expect(received[0].data.name).toBeUndefined();
  });
});

describe("finance money-as-string and date contracts", () => {
  test("fixed asset purchase date rejects an empty string", () => {
    expect(() => CreateFixedAssetDto.parse({ code: "A1", name: "Forklift", purchaseDate: "" })).toThrow();
  });
  test("fixed asset purchase cost rejects a numeric value", () => {
    expect(() => CreateFixedAssetDto.parse({ code: "A1", name: "Forklift", purchaseDate: "2025-01-01", purchaseCost: 100 })).toThrow();
  });
  test("asset disposal date rejects an empty string", () => {
    expect(() => CreateAssetDisposalDto.parse({ assetId: ASSET_ID, disposalDate: "" })).toThrow();
  });
  test("asset disposal proceeds rejects a numeric value", () => {
    expect(() => CreateAssetDisposalDto.parse({ assetId: ASSET_ID, disposalDate: "2025-01-01", disposalMethod: "sold", proceeds: 100 })).toThrow();
  });
  test("asset maintenance date rejects an empty string", () => {
    expect(() => CreateAssetMaintenanceDto.parse({ assetId: ASSET_ID, maintenanceDate: "" })).toThrow();
  });
  test("asset transfer date rejects an empty string", () => {
    expect(() => CreateAssetTransferDto.parse({ assetId: ASSET_ID, toLocation: "Warehouse", transferDate: "" })).toThrow();
  });
  test("asset valuation date rejects an empty string", () => {
    expect(() => CreateAssetValuationDto.parse({ assetId: ASSET_ID, valuationDate: "" })).toThrow();
  });
  test("asset valuation new value rejects a numeric value", () => {
    expect(() => CreateAssetValuationDto.parse({ assetId: ASSET_ID, valuationDate: "2025-01-01", newValue: 100 })).toThrow();
  });
  test("tax return dates reject an empty string", () => {
    expect(() => CreateTaxReturnDto.parse({ period: "2025-01", startDate: "", endDate: "2025-01-31" })).toThrow();
  });
  test("asset category tolerates an empty useful life", () => {
    expect(() => CreateAssetCategoryDto.parse({ name: "Vehicles", usefulLifeMonths: "" })).not.toThrow();
  });
});

describe("finance partial-update defaults", () => {
  test("parsePartial does not inject defaults for omitted fields", () => {
    const body = parsePartial(CreateFixedAssetDto.partial(), { description: "" });
    expect(body.purchaseCost).toBeUndefined();
    expect(body.residualValue).toBeUndefined();
    expect(body.usefulLifeMonths).toBeUndefined();
    expect(body.depreciationMethod).toBeUndefined();
    expect(body.description).toBe("");
  });
  test("parsePartial still validates provided fields", () => {
    expect(() => parsePartial(CreateFixedAssetDto.partial(), { purchaseCost: 123 })).toThrow();
  });
});
