import { describe, expect, test } from "bun:test";
import { BadRequestError, NotFoundError } from "@onetok/shared";

import { ProductService, ProductCategoryService } from "../modules/inventory/services/product.service.js";
import { StockLevelService } from "../modules/inventory/services/stock-level.service.js";
import { WarehouseService } from "../modules/inventory/services/warehouse.service.js";
import { ProductBatchService, SerialNumberService, StockCountService } from "../modules/inventory/services/inventory-extras.service.js";

import { UpdateProductDto, UpdateProductCategoryDto, UpdateWarehouseDto, UpdateProductBatchDto, UpdateSerialNumberDto, CreateProductDto, AdjustStockDto, TransferStockDto, CreateSerialNumberDto } from "../modules/inventory/dto/inventory.dto.js";

const COMPANY = "c1";
const OTHER_COMPANY = "c2";
const PRODUCT = "11111111-1111-4111-8111-111111111111";
const OTHER_PRODUCT = "22222222-2222-4222-8222-222222222222";
const BRANCH = "33333333-3333-4333-8333-333333333333";
const BRANCH2 = "3a3a3a3a-3a3a-4a3a-8a3a-3a3a3a3a3a3a";
const OTHER_BRANCH = "44444444-4444-4444-8444-444444444444";
const WAREHOUSE = "55555555-5555-4555-8555-555555555555";
const OTHER_WAREHOUSE = "66666666-6666-4666-8666-666666666666";
const CATEGORY = "77777777-7777-4777-8777-777777777777";
const OTHER_CATEGORY = "88888888-8888-4888-8888-888888888888";
const USER = "99999999-9999-4999-8999-999999999999";
const COUNT = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

const ownProduct = { id: PRODUCT, companyId: COMPANY } as never;
const otherProduct = { id: OTHER_PRODUCT, companyId: OTHER_COMPANY } as never;
const ownBranch = { id: BRANCH, companyId: COMPANY } as never;
const otherBranch = { id: OTHER_BRANCH, companyId: OTHER_COMPANY } as never;
const ownWarehouse = { id: WAREHOUSE, companyId: COMPANY } as never;
const otherWarehouse = { id: OTHER_WAREHOUSE, companyId: OTHER_COMPANY } as never;
const ownCategory = { id: CATEGORY, companyId: COMPANY } as never;
const otherCategory = { id: OTHER_CATEGORY, companyId: OTHER_COMPANY } as never;

function makeProductRepo(...rows: Array<{ id: string; companyId: string }>): never {
  return {
    findById: async (id: string) => {
      const row = rows.find((r) => r.id === id);
      return row ? (row as never) : (null as never);
    },
    findCategoryById: async (id: string) => {
      const row = rows.find((r) => r.id === id);
      return row ? (row as never) : (null as never);
    },
  } as never;
}

function makeBranchRepo(...rows: Array<{ id: string; companyId: string }>): never {
  return {
    findById: async (id: string) => {
      const row = rows.find((r) => r.id === id);
      return row ? (row as never) : (null as never);
    },
  } as never;
}

describe("Update DTO whitelists (mass-assignment)", () => {
  test("product update rejects companyId/createdAt", () => {
    expect(() => UpdateProductDto.parse({ companyId: OTHER_COMPANY, createdAt: "x", name: "renamed" })).toThrow();
  });

  test("product category update rejects companyId", () => {
    expect(() => UpdateProductCategoryDto.parse({ companyId: OTHER_COMPANY, name: "renamed" })).toThrow();
  });

  test("warehouse update rejects companyId", () => {
    expect(() => UpdateWarehouseDto.parse({ companyId: OTHER_COMPANY, name: "renamed" })).toThrow();
  });

  test("product batch update rejects companyId", () => {
    expect(() => UpdateProductBatchDto.parse({ companyId: OTHER_COMPANY, quantity: 5 })).toThrow();
  });

  test("serial number update rejects companyId", () => {
    expect(() => UpdateSerialNumberDto.parse({ companyId: OTHER_COMPANY, status: "sold" })).toThrow();
  });

  test("strict schemas reject unknown keys", () => {
    expect(() => UpdateProductDto.parse({ id: "x" })).toThrow();
    expect(() => UpdateWarehouseDto.parse({ id: "x" })).toThrow();
    expect(() => UpdateProductBatchDto.parse({ id: "x" })).toThrow();
    expect(() => UpdateSerialNumberDto.parse({ id: "x" })).toThrow();
  });
});

describe("input validation", () => {
  test("product create rejects non-numeric money fields", () => {
    expect(() => CreateProductDto.parse({ sku: "S-1", name: "Widget", costPrice: "abc" })).toThrow();
    expect(() => CreateProductDto.parse({ sku: "S-1", name: "Widget", sellPrice: "-5" })).toThrow();
    expect(() => CreateProductDto.parse({ sku: "S-1", name: "Widget", taxRate: "9.999" })).toThrow();
  });

  test("adjust stock rejects a negative quantity", () => {
    expect(() => AdjustStockDto.parse({ productId: PRODUCT, branchId: BRANCH, type: "in", quantity: -3 })).toThrow();
  });

  test("transfer rejects source equal to destination", () => {
    expect(() => TransferStockDto.parse({ productId: PRODUCT, fromBranchId: BRANCH, toBranchId: BRANCH, quantity: 3 })).toThrow();
  });

  test("serial number create rejects an unknown status", () => {
    expect(() => CreateSerialNumberDto.parse({ productId: PRODUCT, serialNo: "S1", status: "on_the_moon" })).toThrow();
  });
});

describe("inventory valuation money math", () => {
  test("valuation multiplies cost price by quantity with decimal math", async () => {
    const productRepo = {
      findByCompanyId: async () => [{ id: PRODUCT, companyId: COMPANY, sku: "S-1", name: "Widget", costPrice: "20.0000" }],
    } as never;
    const stockLevelRepo = {
      findByCompanyId: async () => [{ productId: PRODUCT, quantity: 5 }, { productId: PRODUCT, quantity: 3 }],
    } as never;
    const svc = new ProductService(productRepo as never, stockLevelRepo as never, {} as never);
    const result = await svc.inventoryValuation(COMPANY);
    expect(result.items[0].value).toBe("160.0000");
    expect(result.totalValue).toBe("160.0000");
    expect(result.count).toBe(1);
  });
});

describe("tenant scoping of stock operations", () => {
  function stockService(product: never, branch: never) {
    const stockLevelRepo = {
      findByProductAndBranch: async () => null as never,
      atomicAdjust: async () => ({} as never),
      transfer: async () => ({} as never),
    };
    return new StockLevelService(stockLevelRepo as never, {} as never, makeProductRepo(product), makeBranchRepo(branch));
  }

  test("adjust stock rejects a product from another tenant", async () => {
    const svc = stockService(otherProduct, ownBranch);
    await expect(svc.adjustStock({ productId: OTHER_PRODUCT, branchId: BRANCH, type: "in", quantity: 5, companyId: COMPANY, createdBy: USER }))
      .rejects.toThrow(NotFoundError);
  });

  test("adjust stock rejects a branch from another tenant", async () => {
    const svc = stockService(ownProduct, otherBranch);
    await expect(svc.adjustStock({ productId: PRODUCT, branchId: OTHER_BRANCH, type: "in", quantity: 5, companyId: COMPANY, createdBy: USER }))
      .rejects.toThrow(NotFoundError);
  });

  test("transfer stock rejects a product from another tenant", async () => {
    const svc = stockService(otherProduct, ownBranch);
    await expect(svc.transferStock({ productId: OTHER_PRODUCT, fromBranchId: BRANCH, toBranchId: BRANCH, quantity: 5, companyId: COMPANY, createdBy: USER }))
      .rejects.toThrow(NotFoundError);
  });

  test("transfer stock rejects a source branch from another tenant", async () => {
    const svc = stockService(ownProduct, otherBranch);
    await expect(svc.transferStock({ productId: PRODUCT, fromBranchId: OTHER_BRANCH, toBranchId: BRANCH, quantity: 5, companyId: COMPANY, createdBy: USER }))
      .rejects.toThrow(NotFoundError);
  });
});

describe("stock adjustment behavior", () => {
  test("adjust in increments stock and records a positive movement", async () => {
    const applied: string[] = [];
    const stockLevelRepo = {
      findByProductAndBranch: async () => null as never,
      atomicAdjust: async (productId: string, branchId: string, companyId: string, delta: number) => {
        applied.push(`${productId}:${branchId}:${companyId}:${delta}`);
        return {} as never;
      },
    };
    const recorded: { movement: { type: string; quantity: number } | null } = { movement: null };
    const stockMovementRepo = {
      create: async (data: unknown) => {
        recorded.movement = data as { type: string; quantity: number };
        return data;
      },
    };
    const svc = new StockLevelService(stockLevelRepo as never, stockMovementRepo as never, makeProductRepo(ownProduct), makeBranchRepo(ownBranch));
    await svc.adjustStock({ productId: PRODUCT, branchId: BRANCH, type: "in", quantity: 5, companyId: COMPANY, createdBy: USER });
    expect(applied).toEqual([`${PRODUCT}:${BRANCH}:${COMPANY}:5`]);
    expect(recorded.movement?.type).toBe("in");
    expect(recorded.movement?.quantity).toBe(5);
  });

  test("adjust out rejects an oversell", async () => {
    const stockLevelRepo = {
      findByProductAndBranch: async () => ({ quantity: 3 }) as never,
      atomicAdjust: async () => ({} as never),
    };
    const svc = new StockLevelService(stockLevelRepo as never, {} as never, makeProductRepo(ownProduct), makeBranchRepo(ownBranch));
    await expect(svc.adjustStock({ productId: PRODUCT, branchId: BRANCH, type: "out", quantity: 5, companyId: COMPANY, createdBy: USER }))
      .rejects.toThrow(BadRequestError);
  });

  test("transfer stock raises bad request on insufficient stock", async () => {
    const stockLevelRepo = {
      transfer: async () => null as never,
    };
    const svc = new StockLevelService(stockLevelRepo as never, {} as never, makeProductRepo(ownProduct), makeBranchRepo(ownBranch));
    await expect(svc.transferStock({ productId: PRODUCT, fromBranchId: BRANCH, toBranchId: BRANCH, quantity: 5, companyId: COMPANY, createdBy: USER }))
      .rejects.toThrow(BadRequestError);
  });

  test("transfer stock delegates to the atomic repository transfer", async () => {
    const transferred: string[] = [];
    const stockLevelRepo = {
      transfer: async (from: { productId: string }, toBranchId: string, movement: { type: string }) => {
        transferred.push(`${from.productId}:${toBranchId}:${movement.type}`);
        return { id: "mov-1", type: "transfer" };
      },
    };
    const svc = new StockLevelService(stockLevelRepo as never, {} as never, makeProductRepo(ownProduct), makeBranchRepo(ownBranch, { id: BRANCH2, companyId: COMPANY } as never));
    const result = await svc.transferStock({ productId: PRODUCT, fromBranchId: BRANCH, toBranchId: BRANCH2, quantity: 5, companyId: COMPANY, createdBy: USER });
    expect(transferred).toEqual([`${PRODUCT}:${BRANCH2}:transfer`]);
    expect(result.type).toBe("transfer");
  });
});

describe("stock count completion", () => {
  function countRepo(existing: { status: string }) {
    return {
      findById: async () => ({ ...existing, id: COUNT, companyId: COMPANY, branchId: BRANCH }),
      updateStatusIf: async (_id: string, from: string, to: string) => {
        if (existing.status !== from) return null as never;
        existing.status = to;
        return { id: COUNT, status: to };
      },
      createItem: async () => ({}),
      delete: async () => {},
    };
  }

  test("completing a non-draft count is rejected", async () => {
    const repo = countRepo({ status: "completed" });
    const svc = new StockCountService(repo as never, {} as never, {} as never, {} as never, {} as never, {} as never);
    await expect(svc.complete(COUNT, { items: [], userId: USER }, COMPANY)).rejects.toThrow(BadRequestError);
  });

  test("completing a draft count adjusts stock to the counted quantity", async () => {
    const repo = countRepo({ status: "draft" });
    const set: string[] = [];
    const movements: string[] = [];
    const svc = new StockCountService(
      repo as never,
      makeProductRepo(ownProduct),
      { setQuantity: async (productId: string, branchId: string, companyId: string, qty: number) => {
        set.push(`${productId}:${branchId}:${companyId}:${qty}`);
        return {} as never;
      } } as never,
      { create: async (data: unknown) => {
        movements.push(JSON.stringify(data));
        return data;
      } } as never,
      {} as never,
      makeBranchRepo(ownBranch) as never,
    );
    await svc.complete(COUNT, {
      items: [{ productId: PRODUCT, systemQuantity: 2, countedQuantity: 7 }],
      userId: USER,
    }, COMPANY);
    expect(set).toEqual([`${PRODUCT}:${BRANCH}:${COMPANY}:7`]);
    expect(movements.length).toBe(1);
    expect(JSON.parse(movements[0]).quantity).toBe(5);
  });

  test("stock count create rejects a warehouse from another tenant", async () => {
    const repo = { create: async () => ({} as never) };
    const warehouseRepo = {
      findById: async (id: string) => (id === WAREHOUSE ? otherWarehouse : null as never),
    } as never;
    const svc = new StockCountService(repo as never, {} as never, {} as never, {} as never, warehouseRepo, makeBranchRepo(ownBranch) as never);
    await expect(svc.create({ warehouseId: OTHER_WAREHOUSE, branchId: BRANCH, countDate: "2026-01-01", companyId: COMPANY, userId: USER }))
      .rejects.toThrow(NotFoundError);
  });
});

describe("batch and serial tenant scoping", () => {
  test("batch create rejects a product from another tenant", async () => {
    const repo = { create: async () => ({} as never) };
    const svc = new ProductBatchService(repo as never, makeProductRepo(otherProduct), { findById: async () => ownWarehouse } as never);
    await expect(svc.create({ productId: OTHER_PRODUCT, warehouseId: WAREHOUSE, batchNo: "B-1", quantity: 0, costPrice: "0.0000", companyId: COMPANY })).rejects.toThrow(NotFoundError);
  });

  test("batch create rejects a warehouse from another tenant", async () => {
    const repo = { create: async () => ({} as never) };
    const svc = new ProductBatchService(repo as never, makeProductRepo(ownProduct), { findById: async () => otherWarehouse } as never);
    await expect(svc.create({ productId: PRODUCT, warehouseId: OTHER_WAREHOUSE, batchNo: "B-1", quantity: 0, costPrice: "0.0000", companyId: COMPANY })).rejects.toThrow(NotFoundError);
  });

  test("serial number create rejects a product from another tenant", async () => {
    const repo = { create: async () => ({} as never) };
    const svc = new SerialNumberService(repo as never, makeProductRepo(otherProduct));
    await expect(svc.create({ productId: OTHER_PRODUCT, serialNo: "S-1", status: "in_stock", companyId: COMPANY })).rejects.toThrow(NotFoundError);
  });
});
