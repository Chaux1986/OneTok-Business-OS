import { describe, expect, test } from "bun:test";
import { BadRequestError, NotFoundError } from "@onetok/shared";

import { calcMonthlyDepreciation } from "../modules/finance/services/fixed-asset.service.js";
import { ExchangeRateService } from "../modules/finance/services/exchange-rate.service.js";
import { TaxReturnService } from "../modules/finance/services/tax.service.js";
import { WhtService } from "../modules/compliance/services/wht.service.js";
import { AssetValuationService } from "../modules/finance/services/asset-valuation.service.js";
import { SwtBracketService } from "../modules/payroll/services/swt-bracket.service.js";
import type { ExchangeRateRepository } from "../modules/finance/repositories/exchange-rate.repository.js";
import type { TaxReturnRepository } from "../modules/finance/repositories/tax.repository.js";
import type { WhtRepository } from "../modules/compliance/repositories/wht.repository.js";
import type { AssetValuationRepository } from "../modules/finance/repositories/asset-valuation.repository.js";
import type { FixedAssetRepository } from "../modules/finance/repositories/fixed-asset.repository.js";
import type { SwtBracketRepository } from "../modules/payroll/repositories/swt-bracket.repository.js";

const COMPANY = "c1";
const OTHER_COMPANY = "c2";

describe("calcMonthlyDepreciation", () => {
  test("straight-line depreciation is cost minus residual over life", () => {
    const amount = calcMonthlyDepreciation({
      purchaseCost: "12000.0000",
      residualValue: "2000.0000",
      usefulLifeMonths: "120",
      depreciationMethod: "straight_line",
      currentValue: "12000.0000",
    });
    expect(amount).toBe("83.3333");
  });

  test("declining-balance is accepted (DTO value, regression for C1)", () => {
    const amount = calcMonthlyDepreciation({
      purchaseCost: "10000.0000",
      residualValue: "0.0000",
      usefulLifeMonths: "60",
      depreciationMethod: "declining_balance",
      currentValue: "10000.0000",
    });
    expect(amount).toBe("333.3333");
  });

  test("legacy declining method still works", () => {
    const amount = calcMonthlyDepreciation({
      purchaseCost: "10000.0000",
      residualValue: "0.0000",
      usefulLifeMonths: "60",
      depreciationMethod: "declining",
      currentValue: "10000.0000",
    });
    expect(amount).toBe("333.3333");
  });

  test("never depreciates below residual value", () => {
    const amount = calcMonthlyDepreciation({
      purchaseCost: "12000.0000",
      residualValue: "2000.0000",
      usefulLifeMonths: "120",
      depreciationMethod: "straight_line",
      currentValue: "2050.0000",
    });
    expect(amount).toBe("50.0000");
  });

  test("returns zero when fully depreciated", () => {
    const amount = calcMonthlyDepreciation({
      purchaseCost: "12000.0000",
      residualValue: "2000.0000",
      usefulLifeMonths: "120",
      depreciationMethod: "straight_line",
      currentValue: "2000.0000",
    });
    expect(amount).toBe("0");
  });

  test("returns zero for unknown methods or zero life", () => {
    const asset = {
      purchaseCost: "10000.0000",
      residualValue: "0.0000",
      usefulLifeMonths: "60",
      depreciationMethod: "units_of_production",
      currentValue: "10000.0000",
    };
    expect(calcMonthlyDepreciation(asset)).toBe("0");
    expect(calcMonthlyDepreciation({ ...asset, usefulLifeMonths: "0" })).toBe("0");
  });
});

function makeExchangeRateService(store: Array<{ companyId: string; fromCurrency: string; toCurrency: string; rate: string }>) {
  const repo: ExchangeRateRepository = {
    findByCompanyAndPair: async (companyId, fromCurrency, toCurrency) => {
      const found = store.find((r) => r.companyId === companyId && r.fromCurrency === fromCurrency && r.toCurrency === toCurrency);
      return found ? (found as never) : (null as never);
    },
    findByCompanyId: async () => [] as never,
    create: async (data) => {
      const row = { ...data, id: "x" };
      return row as never;
    },
    update: async (id, data) => ({ id, ...data }) as never,
    upsert: async (data) => {
      const existing = store.find((r) => r.companyId === data.companyId && r.fromCurrency === data.fromCurrency && r.toCurrency === data.toCurrency);
      if (existing) {
        existing.rate = data.rate;
      } else {
        store.push(data);
      }
      return { ...data, id: "x" } as never;
    },
  };
  return new ExchangeRateService(repo);
}

describe("ExchangeRateService", () => {
  test("same-currency conversion returns a rate of one", async () => {
    const svc = makeExchangeRateService([]);
    expect(await svc.getRate(COMPANY, "PGK", "PGK")).toEqual({ rate: "1" });
  });

  test("missing rate throws instead of returning zero", async () => {
    const svc = makeExchangeRateService([]);
    expect(svc.getRate(COMPANY, "USD", "PGK")).rejects.toThrow(NotFoundError);
  });

  test("convert multiplies with string math", async () => {
    const svc = makeExchangeRateService([
      { companyId: COMPANY, fromCurrency: "USD", toCurrency: "PGK", rate: "3.50000000" },
    ]);
    const result = await svc.convert(COMPANY, "100", "USD", "PGK");
    expect(result.amount).toBe("350.0000");
    expect(result.rate).toBe("3.50000000");
  });

  test("createOrUpdate upserts by company and pair", async () => {
    const store: Array<{ companyId: string; fromCurrency: string; toCurrency: string; rate: string }> = [];
    const svc = makeExchangeRateService(store);
    await svc.createOrUpdate({ companyId: COMPANY, fromCurrency: "USD", toCurrency: "PGK", rate: "3.50000000" });
    expect(store).toHaveLength(1);
    await svc.createOrUpdate({ companyId: COMPANY, fromCurrency: "USD", toCurrency: "PGK", rate: "3.60000000" });
    expect(store).toHaveLength(1);
    expect(store[0].rate).toBe("3.60000000");
  });
});

function makeTaxService(statuses: Record<string, string>) {
  const repo: TaxReturnRepository = {
    findById: async () => null as never,
    findByIdInCompany: async (id, companyId) => {
      if (statuses[id] && companyId === COMPANY) {
        return { id, companyId: COMPANY, status: statuses[id], totalSales: "0", totalPurchases: "0", taxOnSales: "0", taxOnPurchases: "0", netTaxPayable: "0" } as never;
      }
      return null as never;
    },
    findByCompanyId: async () => [] as never,
    create: async (data) => ({ ...data }) as never,
    update: async (id, data) => ({ id, ...data }) as never,
  };
  return new TaxReturnService(repo);
}

describe("TaxReturnService", () => {
  test("cannot recalculate a filed return", async () => {
    const svc = makeTaxService({ t1: "filed" });
    expect(svc.calculateFromInvoices("t1", COMPANY, "1000", "600")).rejects.toThrow(BadRequestError);
  });

  test("cannot file an already-filed return", async () => {
    const svc = makeTaxService({ t1: "filed" });
    expect(svc.file("t1", COMPANY)).rejects.toThrow(BadRequestError);
  });

  test("cannot calculate another company's return", async () => {
    const svc = makeTaxService({ t1: "draft" });
    expect(svc.calculateFromInvoices("t1", OTHER_COMPANY, "1000", "600")).rejects.toThrow(NotFoundError);
  });

  test("calculates GST using string math on a draft", async () => {
    let updated: Record<string, unknown> | null = null;
    const repo: TaxReturnRepository = {
      findById: async () => null as never,
      findByIdInCompany: async (id, companyId) => {
        if (id === "t1" && companyId === COMPANY) {
          return { id, companyId: COMPANY, status: "draft" } as never;
        }
        return null as never;
      },
      findByCompanyId: async () => [] as never,
      create: async (data) => ({ ...data }) as never,
      update: async (id, data) => {
        updated = { id, ...data };
        return updated as never;
      },
    };
    const svc = new TaxReturnService(repo);
    await svc.calculateFromInvoices("t1", COMPANY, "1000", "600");
    expect(updated).toMatchObject({
      totalSales: "1000",
      totalPurchases: "600",
      taxOnSales: "100.0000",
      taxOnPurchases: "60.0000",
      netTaxPayable: "40.0000",
    });
  });
});

function makeWhtService() {
  const repo: WhtRepository = {
    findByCompanyId: async () => [] as never,
    findById: async () => null as never,
    create: async (data) => data as never,
    update: async (id, data) => ({ id, ...data }) as never,
    delete: async (id) => ({ id }) as never,
  };
  return new WhtService(repo);
}

describe("WhtService", () => {
  test("computes WHT and net amounts with string math", async () => {
    let created: Record<string, unknown> | null = null;
    const repo: WhtRepository = {
      findByCompanyId: async () => [] as never,
      findById: async () => null as never,
      create: async (data) => {
        created = { ...data };
        return data as never;
      },
      update: async (id, data) => ({ id, ...data }) as never,
      delete: async (id) => ({ id }) as never,
    };
    const svc = new WhtService(repo);
    await svc.create({ companyId: COMPANY, grossAmount: "1000.0000", whtRate: "5.00" });
    expect(created).toMatchObject({
      grossAmount: "1000.0000",
      whtAmount: "50.0000",
      netAmount: "950.0000",
    });
  });

  test("delete requires the record to belong to the company", async () => {
    const repo: WhtRepository = {
      findByCompanyId: async () => [] as never,
      findById: async (id) => {
        if (id === "w1") {
          return { id: "w1", companyId: OTHER_COMPANY } as never;
        }
        return null as never;
      },
      create: async (data) => data as never,
      update: async (id, data) => ({ id, ...data }) as never,
      delete: async (id) => ({ id }) as never,
    };
    const svc = new WhtService(repo);
    expect(svc.delete("w1", COMPANY)).rejects.toThrow(NotFoundError);
  });
});

function makeAssetValuationService(assets: Array<{ id: string; companyId: string }>) {
  const valuationRepo: AssetValuationRepository = {
    findById: async () => null as never,
    findByIdInCompany: async () => null as never,
    findByCompanyId: async () => [] as never,
    findByAssetIdInCompany: async () => [] as never,
    create: async (data) => ({ ...data, id: "v1" }) as never,
    update: async (id, data) => ({ id, ...data }) as never,
    delete: async (id) => ({ id }) as never,
  };
  const assetRepo: FixedAssetRepository = {
    findById: async (id) => {
      const found = assets.find((a) => a.id === id);
      return found ? (found as never) : (null as never);
    },
    findByIdInCompany: async (id, companyId) => {
      const found = assets.find((a) => a.id === id && a.companyId === companyId);
      return found ? (found as never) : (null as never);
    },
    findByCompanyId: async () => [] as never,
    create: async (data) => ({ ...data }) as never,
    update: async (id, data) => ({ id, ...data }) as never,
  };
  return new AssetValuationService(valuationRepo, assetRepo);
}

describe("AssetValuationService", () => {
  test("create rejects valuations against another company's asset", async () => {
    const svc = makeAssetValuationService([{ id: "a1", companyId: OTHER_COMPANY }]);
    expect(svc.create({ companyId: COMPANY, assetId: "a1", valuationDate: "2026-01-01", newValue: "5000" }))
      .rejects.toThrow(NotFoundError);
  });

  test("create accepts valuations against the company's own asset", async () => {
    let created: Record<string, unknown> | null = null;
    const valuationRepo: AssetValuationRepository = {
      findById: async () => null as never,
      findByIdInCompany: async () => null as never,
      findByCompanyId: async () => [] as never,
      findByAssetIdInCompany: async () => [] as never,
      create: async (data) => {
        created = { ...data };
        return data as never;
      },
      update: async (id, data) => ({ id, ...data }) as never,
      delete: async (id) => ({ id }) as never,
    };
    const assetRepo: FixedAssetRepository = {
      findById: async (id) => {
        if (id === "a1") {
          return { id: "a1", companyId: COMPANY } as never;
        }
        return null as never;
      },
      findByIdInCompany: async (id, companyId) => {
        if (id === "a1" && companyId === COMPANY) {
          return { id: "a1", companyId: COMPANY } as never;
        }
        return null as never;
      },
      findByCompanyId: async () => [] as never,
      create: async (data) => ({ ...data }) as never,
      update: async (id, data) => ({ id, ...data }) as never,
    };
    const svc = new AssetValuationService(valuationRepo, assetRepo);
    await svc.create({ companyId: COMPANY, assetId: "a1", valuationDate: "2026-01-01", newValue: "5000" });
    expect(created).toMatchObject({ companyId: COMPANY, assetId: "a1", newValue: "5000" });
  });

  test("listByAsset scopes by company", async () => {
    const svc = makeAssetValuationService([{ id: "a1", companyId: OTHER_COMPANY }]);
    expect(svc.listByAsset("a1", COMPANY)).rejects.toThrow(NotFoundError);
  });
});

function makeSwtBracketService(brackets: Array<{ id: string; companyId: string; fromAmount: string; toAmount: string; bracketLabel: string }>) {
  const repo: SwtBracketRepository = {
    findByCompanyId: async (companyId) => brackets.filter((b) => b.companyId === companyId) as never,
    findAllByCompanyId: async (companyId) => brackets.filter((b) => b.companyId === companyId) as never,
    findById: async (id) => {
      const found = brackets.find((b) => b.id === id);
      return found ? (found as never) : (null as never);
    },
    create: async (data) => ({ ...data, id: "b1" }) as never,
    update: async (id, data) => ({ id, ...data }) as never,
    delete: async (id) => ({ id }) as never,
  };
  return new SwtBracketService(repo);
}

describe("SwtBracketService", () => {
  test("create rejects overlapping brackets", async () => {
    const svc = makeSwtBracketService([
      { id: "b1", companyId: COMPANY, fromAmount: "0.0000", toAmount: "10000.0000", bracketLabel: "First" },
    ]);
    expect(svc.create({ companyId: COMPANY, bracketOrder: 2, fromAmount: "5000.0000", toAmount: "20000.0000", rate: "0.10", bracketLabel: "Second" }))
      .rejects.toThrow(BadRequestError);
  });

  test("create accepts non-overlapping brackets", async () => {
    let created: Record<string, unknown> | null = null;
    const repo: SwtBracketRepository = {
      findByCompanyId: async (companyId) => (companyId === COMPANY ? [{ id: "b1", companyId: COMPANY, fromAmount: "0.0000", toAmount: "10000.0000", bracketLabel: "First" }] : []) as never,
      findAllByCompanyId: async (companyId) => (companyId === COMPANY ? [{ id: "b1", companyId: COMPANY, fromAmount: "0.0000", toAmount: "10000.0000", bracketLabel: "First" }] : []) as never,
      findById: async (id) => {
        if (id === "b1") {
          return { id: "b1", companyId: COMPANY, fromAmount: "0.0000", toAmount: "10000.0000", bracketLabel: "First" } as never;
        }
        return null as never;
      },
      create: async (data) => {
        created = { ...data };
        return data as never;
      },
      update: async (id, data) => ({ id, ...data }) as never,
      delete: async (id) => ({ id }) as never,
    };
    const svc = new SwtBracketService(repo);
    await svc.create({ companyId: COMPANY, bracketOrder: 2, fromAmount: "10000.0000", toAmount: "20000.0000", rate: "0.10", bracketLabel: "Second" });
    expect(created).toMatchObject({ companyId: COMPANY, bracketLabel: "Second" });
  });

  test("update and delete require the bracket to belong to the company", async () => {
    const svc = makeSwtBracketService([{ id: "b1", companyId: OTHER_COMPANY, fromAmount: "0.0000", toAmount: "10000.0000", bracketLabel: "Foreign" }]);
    expect(svc.update("b1", { rate: "0.20" }, COMPANY)).rejects.toThrow(NotFoundError);
    expect(svc.delete("b1", COMPANY)).rejects.toThrow(NotFoundError);
  });
});
