import { describe, expect, test } from "bun:test";
import { NotFoundError } from "@onetok/shared";
import { AssetDisposalService } from "../modules/finance/services/asset-disposal.service.js";
import { AssetMaintenanceService } from "../modules/finance/services/asset-maintenance.service.js";
import { AssetTransferService } from "../modules/finance/services/asset-transfer.service.js";
import { AssetValuationService } from "../modules/finance/services/asset-valuation.service.js";
import { AssetCategoryService } from "../modules/finance/services/asset-category.service.js";
import { TaxReturnService } from "../modules/finance/services/tax.service.js";
import { FixedAssetService } from "../modules/finance/services/fixed-asset.service.js";
import type { AssetDisposalRepository } from "../modules/finance/repositories/asset-disposal.repository.js";
import type { AssetMaintenanceRepository } from "../modules/finance/repositories/asset-maintenance.repository.js";
import type { AssetTransferRepository } from "../modules/finance/repositories/asset-transfer.repository.js";
import type { AssetValuationRepository } from "../modules/finance/repositories/asset-valuation.repository.js";
import type { AssetCategoryRepository } from "../modules/finance/repositories/asset-category.repository.js";
import type { TaxReturnRepository } from "../modules/finance/repositories/tax.repository.js";
import type { FixedAssetRepository } from "../modules/finance/repositories/fixed-asset.repository.js";
import type { DepreciationScheduleRepository } from "../modules/finance/repositories/depreciation-schedule.repository.js";

const COMPANY = "c1";
const OTHER_COMPANY = "c2";
const ASSET = "asset-1";

const assetRow = (companyId: string) => ({
  id: ASSET,
  companyId,
  code: "FA-001",
  name: "Forklift",
  description: null,
  category: null,
  purchaseDate: "2025-01-01",
  purchaseCost: "50000",
  residualValue: "5000",
  usefulLifeMonths: "60",
  depreciationMethod: "straight_line",
  currentValue: "50000",
  accumulatedDepreciation: "0",
  status: "active",
  location: null,
  serialNumber: null,
  notes: null,
  createdAt: new Date(),
  updatedAt: new Date(),
});

const childRow = (companyId: string) => ({
  id: "child-1",
  companyId,
  assetId: ASSET,
  createdAt: new Date(),
});

describe("AssetDisposalService (cross-tenant)", () => {
  test("listByAsset scopes the query to the caller company", async () => {
    const calls: Array<[string, string]> = [];
    const repo = {
      findByAssetIdInCompany: async (assetId: string, companyId: string) => {
        calls.push([assetId, companyId]);
        return [];
      },
    } as unknown as AssetDisposalRepository;
    const assetRepo = {
      findByIdInCompany: async (assetId: string, companyId: string) => (companyId === OTHER_COMPANY ? assetRow(OTHER_COMPANY) : null),
    } as unknown as FixedAssetRepository;
    const svc = new AssetDisposalService(repo, assetRepo);

    await expect(svc.listByAsset(ASSET, COMPANY)).rejects.toBeInstanceOf(NotFoundError);
    await svc.listByAsset(ASSET, OTHER_COMPANY);
    expect(calls).toEqual([[ASSET, OTHER_COMPANY]]);
  });

  test("getById rejects a disposal owned by another company", async () => {
    const repo = {
      findByIdInCompany: async (_id: string, companyId: string) => (companyId === OTHER_COMPANY ? childRow(OTHER_COMPANY) : null),
    } as unknown as AssetDisposalRepository;
    const svc = new AssetDisposalService(repo, {} as FixedAssetRepository);

    await expect(svc.getById("child-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
    const own = await svc.getById("child-1", OTHER_COMPANY);
    expect(own.assetId).toBe(ASSET);
  });

  test("update rejects a disposal owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as AssetDisposalRepository;
    const svc = new AssetDisposalService(repo, {} as FixedAssetRepository);

    await expect(svc.update("child-1", { reason: "sold" }, COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("delete rejects a disposal owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as AssetDisposalRepository;
    const svc = new AssetDisposalService(repo, {} as FixedAssetRepository);

    await expect(svc.delete("child-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("AssetMaintenanceService (cross-tenant)", () => {
  test("listByAsset scopes the query to the caller company", async () => {
    const calls: Array<[string, string]> = [];
    const repo = {
      findByAssetIdInCompany: async (assetId: string, companyId: string) => {
        calls.push([assetId, companyId]);
        return [];
      },
    } as unknown as AssetMaintenanceRepository;
    const assetRepo = {
      findByIdInCompany: async () => assetRow(OTHER_COMPANY),
    } as unknown as FixedAssetRepository;
    const svc = new AssetMaintenanceService(repo, assetRepo);

    await svc.listByAsset(ASSET, OTHER_COMPANY);
    expect(calls).toEqual([[ASSET, OTHER_COMPANY]]);
  });

  test("getById rejects a maintenance record owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as AssetMaintenanceRepository;
    const svc = new AssetMaintenanceService(repo, {} as FixedAssetRepository);

    await expect(svc.getById("child-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });

  test("update rejects a maintenance record owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as AssetMaintenanceRepository;
    const svc = new AssetMaintenanceService(repo, {} as FixedAssetRepository);

    await expect(svc.update("child-1", { cost: "10" }, COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("AssetTransferService (cross-tenant)", () => {
  test("listByAsset scopes the query to the caller company", async () => {
    const calls: Array<[string, string]> = [];
    const repo = {
      findByAssetIdInCompany: async (assetId: string, companyId: string) => {
        calls.push([assetId, companyId]);
        return [];
      },
    } as unknown as AssetTransferRepository;
    const assetRepo = {
      findByIdInCompany: async () => assetRow(OTHER_COMPANY),
    } as unknown as FixedAssetRepository;
    const svc = new AssetTransferService(repo, assetRepo);

    await svc.listByAsset(ASSET, OTHER_COMPANY);
    expect(calls).toEqual([[ASSET, OTHER_COMPANY]]);
  });

  test("getById rejects a transfer owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as AssetTransferRepository;
    const svc = new AssetTransferService(repo, {} as FixedAssetRepository);

    await expect(svc.getById("child-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("AssetValuationService (cross-tenant)", () => {
  test("listByAsset scopes the query to the caller company", async () => {
    const calls: Array<[string, string]> = [];
    const repo = {
      findByAssetIdInCompany: async (assetId: string, companyId: string) => {
        calls.push([assetId, companyId]);
        return [];
      },
    } as unknown as AssetValuationRepository;
    const assetRepo = {
      findByIdInCompany: async () => assetRow(OTHER_COMPANY),
    } as unknown as FixedAssetRepository;
    const svc = new AssetValuationService(repo, assetRepo);

    await svc.listByAsset(ASSET, OTHER_COMPANY);
    expect(calls).toEqual([[ASSET, OTHER_COMPANY]]);
  });

  test("getById rejects a valuation owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as AssetValuationRepository;
    const svc = new AssetValuationService(repo, {} as FixedAssetRepository);

    await expect(svc.getById("child-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("AssetCategoryService (cross-tenant)", () => {
  test("getById rejects a category owned by another company", async () => {
    const repo = {
      findByIdInCompany: async (_id: string, companyId: string) =>
        companyId === OTHER_COMPANY ? { id: "cat-1", companyId, name: "Vehicles", description: null, depreciationMethod: null, usefulLifeMonths: null, isActive: true, createdAt: new Date(), updatedAt: new Date() } : null,
    } as unknown as AssetCategoryRepository;
    const svc = new AssetCategoryService(repo);

    await expect(svc.getById("cat-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
    const own = await svc.getById("cat-1", OTHER_COMPANY);
    expect(own.name).toBe("Vehicles");
  });

  test("update rejects a category owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as AssetCategoryRepository;
    const svc = new AssetCategoryService(repo);

    await expect(svc.update("cat-1", { name: "renamed" }, COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("TaxReturnService (cross-tenant)", () => {
  test("getById rejects a tax return owned by another company", async () => {
    const repo = {
      findByIdInCompany: async (_id: string, companyId: string) =>
        companyId === OTHER_COMPANY ? { id: "tax-1", companyId, taxType: "GST", period: "2025-01", startDate: "2025-01-01", endDate: "2025-01-31", status: "draft", createdAt: new Date(), updatedAt: new Date() } : null,
    } as unknown as TaxReturnRepository;
    const svc = new TaxReturnService(repo);

    await expect(svc.getById("tax-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
    const own = await svc.getById("tax-1", OTHER_COMPANY);
    expect(own.status).toBe("draft");
  });

  test("file rejects a tax return owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as TaxReturnRepository;
    const svc = new TaxReturnService(repo);

    await expect(svc.file("tax-1", COMPANY)).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("FixedAssetService (cross-tenant)", () => {
  test("getById rejects a fixed asset owned by another company", async () => {
    const repo = {
      findByIdInCompany: async (_id: string, companyId: string) => (companyId === OTHER_COMPANY ? assetRow(OTHER_COMPANY) : null),
    } as unknown as FixedAssetRepository;
    const scheduleRepo = {
      findByAssetIdInCompany: async () => [],
    } as unknown as DepreciationScheduleRepository;
    const svc = new FixedAssetService(repo, scheduleRepo);

    await expect(svc.getById(ASSET, COMPANY)).rejects.toBeInstanceOf(NotFoundError);
    const own = await svc.getById(ASSET, OTHER_COMPANY);
    expect(own.name).toBe("Forklift");
  });

  test("depreciate rejects a fixed asset owned by another company", async () => {
    const repo = {
      findByIdInCompany: async () => null,
    } as unknown as FixedAssetRepository;
    const scheduleRepo = {} as DepreciationScheduleRepository;
    const svc = new FixedAssetService(repo, scheduleRepo);

    await expect(svc.depreciate(ASSET, COMPANY, "100")).rejects.toBeInstanceOf(NotFoundError);
  });
});
