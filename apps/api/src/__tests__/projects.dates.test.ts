import { describe, expect, test } from "bun:test";
import { ProjectService } from "../modules/projects/services/project.service.js";
import { MilestoneService } from "../modules/projects/services/milestone.service.js";
import { RiskService } from "../modules/projects/services/risk.service.js";

const COMPANY = "c1";
const UUID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

function projectRow(companyId: string) {
  return { id: "project-1", companyId, code: "P1", name: "P", budget: "0", spent: "0", status: "active" };
}

function projectService(rows: Array<ReturnType<typeof projectRow>>) {
  const received: { op: string; id?: string; data: Record<string, unknown> }[] = [];
  const projectRepo = {
    findById: async (id: string) => rows.find((r) => r.id === id) ?? null,
    create: async (data: unknown) => data,
    update: async (id: string, data: Record<string, unknown>) => {
      received.push({ op: "project.update", id, data });
      return data;
    },
    delete: async () => {},
    findExpensesByProjectId: async () => [],
    createExpense: async (data: unknown) => {
      received.push({ op: "expense.create", data: data as Record<string, unknown> });
      return data;
    },
    deleteExpense: async () => {},
  };
  const taskRepo = {
    findById: async (id: string) => rows.find((r) => r.id === id) ?? null,
    findByIdInCompany: async (id: string, companyId: string) => rows.find((r) => r.id === id) ?? null,
    create: async (data: unknown) => data,
    update: async (id: string, data: Record<string, unknown>) => {
      received.push({ op: "task.update", id, data });
      return data;
    },
  };
  return { svc: new ProjectService(projectRepo as never, taskRepo as never), received };
}

function milestoneService(rows: Array<{ id: string }>) {
  const received: { id: string; data: Record<string, unknown> }[] = [];
  const repo = {
    findById: async (id: string) => rows.find((r) => r.id === id) ?? null,
    findByIdInCompany: async (id: string, companyId: string) => rows.find((r) => r.id === id) ?? null,
    create: async (data: unknown) => data,
    update: async (id: string, data: Record<string, unknown>) => {
      received.push({ id, data });
      return data;
    },
    delete: async () => {},
  };
  const projectRepo = {
    findById: async (id: string) => ({ id, companyId: COMPANY }),
  };
  return { svc: new MilestoneService(repo as never, projectRepo as never), received };
}

function riskService(rows: Array<{ id: string; companyId: string }>) {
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
  return { svc: new RiskService(repo as never, { findById: async () => null } as never), received };
}

describe("project empty-string handling (empty dates/amounts must not reach Postgres)", () => {
  test("create normalizes empty dates/description/notes and empty budget", async () => {
    const { svc } = projectService([]);
    const created = (await svc.create({
      companyId: COMPANY,
      code: "P1",
      name: "Project",
      budget: "",
      currency: "PGK",
      description: "",
      startDate: "",
      dueDate: "",
      notes: "",
    })) as Record<string, unknown>;
    expect(created.startDate).toBeNull();
    expect(created.dueDate).toBeNull();
    expect(created.description).toBeNull();
    expect(created.notes).toBeNull();
    expect(created.budget).toBe("0");
  });

  test("create keeps a real date", async () => {
    const { svc } = projectService([]);
    const created = (await svc.create({
      companyId: COMPANY,
      code: "P1",
      name: "Project",
      budget: "100",
      currency: "PGK",
      startDate: "2026-01-01",
      dueDate: "2026-12-31",
    })) as Record<string, unknown>;
    expect(created.startDate).toBe("2026-01-01");
    expect(created.dueDate).toBe("2026-12-31");
  });

  test("update normalizes empty dates and drops empty budget", async () => {
    const { svc, received } = projectService([projectRow(COMPANY)]);
    await svc.update(
      "project-1",
      { startDate: "", dueDate: "", description: "", notes: "", budget: "" },
      COMPANY,
    );
    expect(received).toHaveLength(1);
    expect(received[0].data.startDate).toBeNull();
    expect(received[0].data.dueDate).toBeNull();
    expect(received[0].data.description).toBeNull();
    expect(received[0].data.notes).toBeNull();
    expect("budget" in received[0].data).toBe(false);
  });

  test("addTask normalizes empty dates/hours/assignee", async () => {
    const { svc } = projectService([projectRow(COMPANY)]);
    const created = (await svc.addTask(
      "project-1",
      {
        name: "Task",
        priority: "medium",
        description: "",
        assignedTo: "",
        startDate: "",
        dueDate: "",
        estimatedHours: "",
      },
      COMPANY,
    )) as Record<string, unknown>;
    expect(created.startDate).toBeNull();
    expect(created.dueDate).toBeNull();
    expect(created.assignedTo).toBeNull();
    expect(created.description).toBeNull();
    expect(created.estimatedHours).toBe("0");
  });

  test("updateTask normalizes empty dates/hours/assignee", async () => {
    const { svc, received } = projectService([projectRow(COMPANY)]);
    await svc.updateTask(
      "project-1",
      { startDate: "", dueDate: "", assignedTo: "", description: "", estimatedHours: "" },
      COMPANY,
    );
    expect(received[0].op).toBe("task.update");
    expect(received[0].data.startDate).toBeNull();
    expect(received[0].data.dueDate).toBeNull();
    expect(received[0].data.assignedTo).toBeNull();
    expect(received[0].data.description).toBeNull();
    expect("estimatedHours" in received[0].data).toBe(false);
  });

  test("addExpense normalizes empty description/reference", async () => {
    const { svc, received } = projectService([projectRow(COMPANY)]);
    await svc.addExpense(
      "project-1",
      { date: "2026-01-15", category: "Labor", amount: "100.00", description: "", reference: "", referenceType: "", companyId: COMPANY },
    );
    const expense = received.find((r) => r.op === "expense.create");
    expect(expense?.data.description).toBeNull();
    expect(expense?.data.reference).toBeNull();
    expect(expense?.data.referenceType).toBeNull();
  });
});

describe("milestone empty-string handling", () => {
  test("create normalizes empty due date", async () => {
    const { svc } = milestoneService([]);
    const created = (await svc.create({
      companyId: COMPANY,
      projectId: UUID,
      name: "M1",
      dueDate: "",
      description: "",
      notes: "",
    })) as Record<string, unknown>;
    expect(created.dueDate).toBeNull();
    expect(created.description).toBeNull();
    expect(created.notes).toBeNull();
  });

  test("update normalizes empty due date", async () => {
    const { svc, received } = milestoneService([{ id: "m-1" }]);
    await svc.update("m-1", { dueDate: "", description: "", notes: "" }, COMPANY);
    expect(received[0].data.dueDate).toBeNull();
    expect(received[0].data.description).toBeNull();
    expect(received[0].data.notes).toBeNull();
  });
});

describe("risk empty-string handling", () => {
  test("create normalizes empty due date and plan fields", async () => {
    const { svc } = riskService([]);
    const created = (await svc.create({
      companyId: COMPANY,
      projectId: UUID,
      name: "R1",
      description: "",
      mitigationPlan: "",
      contingencyPlan: "",
      owner: "",
      dueDate: "",
    })) as Record<string, unknown>;
    expect(created.dueDate).toBeNull();
    expect(created.description).toBeNull();
    expect(created.mitigationPlan).toBeNull();
    expect(created.contingencyPlan).toBeNull();
    expect(created.owner).toBeNull();
  });

  test("update normalizes empty due date and plan fields", async () => {
    const { svc, received } = riskService([{ id: "r-1", companyId: COMPANY }]);
    await svc.update(
      "r-1",
      { dueDate: "", description: "", mitigationPlan: "", contingencyPlan: "", owner: "" },
      COMPANY,
    );
    expect(received[0].data.dueDate).toBeNull();
    expect(received[0].data.description).toBeNull();
    expect(received[0].data.mitigationPlan).toBeNull();
    expect(received[0].data.contingencyPlan).toBeNull();
    expect(received[0].data.owner).toBeNull();
  });
});
