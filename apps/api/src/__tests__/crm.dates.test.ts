import { describe, expect, test } from "bun:test";
import { LeadService, ActivityService } from "../modules/crm/services/crm.service.js";
import { DealService } from "../modules/crm/services/deal.service.js";
import { CampaignService } from "../modules/crm/services/campaign.service.js";

const COMPANY = "c1";

function row(companyId: string) {
  return {
    id: "deal-1",
    companyId,
    name: "x",
    accountId: null,
    stage: "prospecting",
    amount: "0",
    currency: "PGK",
    probability: 0,
    expectedCloseDate: null,
    assignedTo: null,
    description: null,
  };
}

function leadService(rows: Array<ReturnType<typeof row>>) {
  const received: { id: string; data: Record<string, unknown> }[] = [];
  const repo = {
    findById: async (id: string) => rows.find((r) => r.id === id) ?? null,
    create: async (data: unknown) => data,
    update: async (id: string, data: Record<string, unknown>) => {
      received.push({ id, data });
      return data;
    },
  };
  return { svc: new LeadService(repo as never), received };
}

function dealService(rows: Array<ReturnType<typeof row>>) {
  const received: { id: string; data: Record<string, unknown> }[] = [];
  const repo = {
    findById: async (id: string) => rows.find((r) => r.id === id) ?? null,
    create: async (data: unknown) => data,
    update: async (id: string, data: Record<string, unknown>) => {
      received.push({ id, data });
      return data;
    },
    delete: async () => {},
  };
  return { svc: new DealService(repo as never), received };
}

function campaignService(rows: Array<ReturnType<typeof row>>) {
  const received: { id: string; data: Record<string, unknown> }[] = [];
  const repo = {
    findById: async (id: string) => rows.find((r) => r.id === id) ?? null,
    create: async (data: unknown) => data,
    update: async (id: string, data: Record<string, unknown>) => {
      received.push({ id, data });
      return data;
    },
    delete: async () => {},
  };
  return { svc: new CampaignService(repo as never), received };
}

describe("lead empty-string handling (empty dates must not reach Postgres)", () => {
  test("create normalizes empty date/strings to null", async () => {
    const { svc } = leadService([]);
    const created = (await svc.create({
      companyId: COMPANY,
      title: "Lead",
      value: "100",
      currency: "PGK",
      status: "new",
      assignedTo: "",
      expectedCloseDate: "",
      source: "",
      description: "",
    })) as Record<string, unknown>;
    expect(created.expectedCloseDate).toBeNull();
    expect(created.assignedTo).toBeNull();
    expect(created.source).toBeNull();
    expect(created.description).toBeNull();
  });

  test("create keeps a real date", async () => {
    const { svc } = leadService([]);
    const created = (await svc.create({
      companyId: COMPANY,
      title: "Lead",
      value: "100",
      currency: "PGK",
      status: "new",
      expectedCloseDate: "2026-09-01",
    })) as Record<string, unknown>;
    expect(created.expectedCloseDate).toBe("2026-09-01");
  });

  test("update normalizes empty date to null and drops empty value", async () => {
    const { svc, received } = leadService([row(COMPANY)]);
    await svc.update("deal-1", { expectedCloseDate: "", value: "", assignedTo: "" }, COMPANY);
    expect(received).toHaveLength(1);
    expect(received[0].data.expectedCloseDate).toBeNull();
    expect(received[0].data.assignedTo).toBeNull();
    expect("value" in received[0].data).toBe(false);
  });

  test("update keeps a real date", async () => {
    const { svc, received } = leadService([row(COMPANY)]);
    await svc.update("deal-1", { expectedCloseDate: "2026-10-01", value: "200" }, COMPANY);
    expect(received[0].data.expectedCloseDate).toBe("2026-10-01");
  });
});

describe("deal empty-string handling", () => {
  test("create normalizes empty date to null", async () => {
    const { svc } = dealService([]);
    const created = (await svc.create({
      companyId: COMPANY,
      name: "Deal",
      amount: "500",
      expectedCloseDate: "",
      assignedTo: "",
      description: "",
    })) as Record<string, unknown>;
    expect(created.expectedCloseDate).toBeNull();
    expect(created.assignedTo).toBeNull();
    expect(created.description).toBeNull();
  });

  test("update normalizes empty date to null and empty account to skip", async () => {
    const { svc, received } = dealService([row(COMPANY)]);
    await svc.update("deal-1", { accountId: "", expectedCloseDate: "", assignedTo: "" }, COMPANY);
    expect(received[0].data.expectedCloseDate).toBeNull();
    expect(received[0].data.assignedTo).toBeNull();
    expect(received[0].data.accountId).toBeUndefined();
  });

  test("update keeps a real date", async () => {
    const { svc, received } = dealService([row(COMPANY)]);
    await svc.update("deal-1", { expectedCloseDate: "2026-11-01" }, COMPANY);
    expect(received[0].data.expectedCloseDate).toBe("2026-11-01");
  });
});

describe("activity empty-string handling", () => {
  function activityService(rows: Array<{ id: string; companyId?: string }>) {
    const received: { id: string; data: Record<string, unknown> }[] = [];
    const repo = {
      findById: async (id: string) => rows.find((r) => r.id === id) ?? null,
      findByContactId: async () => [],
      create: async (data: unknown) => data,
      update: async (id: string, data: Record<string, unknown>) => {
        received.push({ id, data });
        return data;
      },
      delete: async () => {},
    };
    return { svc: new ActivityService(repo as never), received };
  }

  test("create normalizes empty lead/contact/due date", async () => {
    const { svc } = activityService([]);
    const created = (await svc.create({
      companyId: COMPANY,
      type: "call",
      subject: "Follow up",
      leadId: "",
      contactId: "",
      description: "",
      dueDate: "",
    })) as Record<string, unknown>;
    expect(created.leadId).toBeNull();
    expect(created.contactId).toBeNull();
    expect(created.description).toBeNull();
    expect(created.dueDate).toBeNull();
  });

  test("update normalizes empty lead/contact/due date", async () => {
    const { svc, received } = activityService([{ id: "a-1", companyId: COMPANY }]);
    await svc.update("a-1", { leadId: "", contactId: "", description: "", dueDate: "" }, COMPANY);
    expect(received[0].data.leadId).toBeNull();
    expect(received[0].data.contactId).toBeNull();
    expect(received[0].data.description).toBeNull();
    expect(received[0].data.dueDate).toBeNull();
  });
});

describe("campaign empty-string handling", () => {
  test("create normalizes empty dates to null", async () => {
    const { svc } = campaignService([]);
    const created = (await svc.create({
      companyId: COMPANY,
      name: "Campaign",
      budget: "100",
      startDate: "",
      endDate: "",
      description: "",
    })) as Record<string, unknown>;
    expect(created.startDate).toBeNull();
    expect(created.endDate).toBeNull();
    expect(created.description).toBeNull();
  });

  test("update normalizes empty dates to null", async () => {
    const { svc, received } = campaignService([row(COMPANY)]);
    await svc.update("deal-1", { startDate: "", endDate: "" }, COMPANY);
    expect(received[0].data.startDate).toBeNull();
    expect(received[0].data.endDate).toBeNull();
  });

  test("update keeps real dates", async () => {
    const { svc, received } = campaignService([row(COMPANY)]);
    await svc.update("deal-1", { startDate: "2026-01-01", endDate: "2026-12-31" }, COMPANY);
    expect(received[0].data.startDate).toBe("2026-01-01");
    expect(received[0].data.endDate).toBe("2026-12-31");
  });
});
