import { describe, expect, test } from "bun:test";
import { CreateDealDto, UpdateDealDto } from "../modules/crm/dto/deal.dto.js";
import { CreateCampaignDto } from "../modules/crm/dto/campaign.dto.js";
import { CreateLeadDto, UpdateLeadDto } from "../modules/crm/dto/crm.dto.js";
import { CreateBudgetDto } from "../modules/projects/dto/budget.dto.js";
import { CreateProjectDto, CreateProjectExpenseDto } from "../modules/projects/dto/project.dto.js";

const UUID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

describe("CRM money-field contracts (money-as-string)", () => {
  test("deal amount rejects a numeric value", () => {
    expect(() => CreateDealDto.parse({ name: "Big Deal", amount: 1000.5 })).toThrow();
  });
  test("deal amount accepts a string amount", () => {
    expect(CreateDealDto.parse({ name: "Big Deal", amount: "1000.5000" }).amount).toBe("1000.5000");
  });
  test("deal amount rejects a non-numeric string", () => {
    expect(() => CreateDealDto.parse({ name: "Big Deal", amount: "abc" })).toThrow();
  });
  test("deal update rejects a numeric amount", () => {
    expect(() => UpdateDealDto.parse({ amount: 5 })).toThrow();
  });
  test("deal update accepts an empty account id (web sends it when unselected)", () => {
    expect(() => UpdateDealDto.parse({ accountId: "" })).not.toThrow();
  });
  test("deal update rejects an invalid account id", () => {
    expect(() => UpdateDealDto.parse({ accountId: "not-a-uuid" })).toThrow();
  });
  test("campaign budget rejects a numeric value", () => {
    expect(() => CreateCampaignDto.parse({ name: "Launch", budget: 500 })).toThrow();
  });
  test("campaign budget accepts a string amount", () => {
    expect(CreateCampaignDto.parse({ name: "Launch", budget: "500.00" }).budget).toBe("500.00");
  });
  test("lead value rejects a numeric value", () => {
    expect(() => CreateLeadDto.parse({ title: "Hot lead", value: 250 })).toThrow();
  });
  test("lead value accepts a string amount", () => {
    expect(CreateLeadDto.parse({ title: "Hot lead", value: "250.0000" }).value).toBe("250.0000");
  });
  test("lead value defaults to zero string when omitted", () => {
    expect(CreateLeadDto.parse({ title: "Cold lead" }).value).toBe("0");
  });
  test("lead update rejects a numeric value", () => {
    expect(() => UpdateLeadDto.parse({ value: 999 })).toThrow();
  });
  test("lead update rejects an empty-string value", () => {
    expect(() => UpdateLeadDto.parse({ value: "" })).toThrow();
  });
  test("lead update accepts a string amount", () => {
    expect(UpdateLeadDto.parse({ value: "250.0000" }).value).toBe("250.0000");
  });
});

describe("project budget money-field contracts (money-as-string)", () => {
  test("budget amounts reject numeric values", () => {
    expect(() =>
      CreateBudgetDto.parse({ projectId: UUID, category: "Labor", plannedAmount: 1000 }),
    ).toThrow();
    expect(() =>
      CreateBudgetDto.parse({ projectId: UUID, category: "Labor", actualAmount: 250.5 }),
    ).toThrow();
  });
  test("budget amounts accept string values", () => {
    const parsed = CreateBudgetDto.parse({
      projectId: UUID,
      category: "Labor",
      plannedAmount: "1000.0000",
      actualAmount: "250.5000",
    });
    expect(parsed.plannedAmount).toBe("1000.0000");
    expect(parsed.actualAmount).toBe("250.5000");
  });
  test("project budget rejects a numeric value", () => {
    expect(() => CreateProjectDto.parse({ code: "P1", name: "Proj", budget: 500 })).toThrow();
  });
  test("project budget accepts a string amount", () => {
    expect(CreateProjectDto.parse({ code: "P1", name: "Proj", budget: "500.00" }).budget).toBe("500.00");
  });
  test("project expense amount rejects a numeric value", () => {
    expect(() =>
      CreateProjectExpenseDto.parse({ date: "2026-01-15", category: "Labor", amount: 100 }),
    ).toThrow();
  });
  test("project expense amount accepts a string amount", () => {
    const parsed = CreateProjectExpenseDto.parse({
      date: "2026-01-15",
      category: "Labor",
      amount: "100.5000",
    });
    expect(parsed.amount).toBe("100.5000");
  });
  test("project expense rejects an empty date", () => {
    expect(() =>
      CreateProjectExpenseDto.parse({ date: "", category: "Labor", amount: "100" }),
    ).toThrow();
  });
});
