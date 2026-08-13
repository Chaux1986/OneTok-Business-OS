import { describe, expect, test } from "bun:test";
import { DepreciationScheduleRepository } from "../modules/finance/repositories/depreciation-schedule.repository.js";

describe("DepreciationScheduleRepository.findLastForAsset", () => {
  test("orders by period date descending so the most recent schedule is returned", () => {
    const repo = new DepreciationScheduleRepository();
    const { sql } = repo.findLastForAssetQuery("asset-1").toSQL();
    expect(sql).toMatch(/desc/i);
    expect(sql).toMatch(/order by/i);
    expect(sql).toMatch(/limit/i);
  });
});
