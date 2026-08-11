import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  date,
  integer,
  decimal,
  boolean,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";


export const projects = pgTable(
  "projects",
  {

    id: uuid("id")
      .defaultRandom()
      .primaryKey(),

    companyId: uuid("company_id")
      .notNull()
      .references(
        () => companies.id,
        { onDelete: "cascade" },
      ),

    code: varchar("code", { length: 20 })
      .notNull(),

    name: varchar("name", { length: 255 })
      .notNull(),

    description: text("description"),

    status: varchar("status", {
      length: 20,
    })
      .notNull()
      .default("active"),

    startDate: date("start_date"),

    dueDate: date("due_date"),

    completedDate: date("completed_date"),

    budget: decimal("budget", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),

    spent: decimal("spent", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),

    currency: varchar("currency", {
      length: 3,
    })
      .default("PGK"),

    progress: integer("progress")
      .notNull()
      .default(0),

    notes: text("notes"),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),

  },

  (table) => ({

    companyIdx: index(
      "projects_company_idx",
    ).on(table.companyId),

    statusIdx: index(
      "projects_status_idx",
    ).on(table.status),

    codeUnique: uniqueIndex(
      "projects_company_code_idx",
    ).on(
      table.companyId,
      table.code,
    ),

  }),
);


export const projectTasks = pgTable(
  "project_tasks",
  {

    id: uuid("id")
      .defaultRandom()
      .primaryKey(),

    projectId: uuid("project_id")
      .notNull()
      .references(
        () => projects.id,
        { onDelete: "cascade" },
      ),

    name: varchar("name", { length: 255 })
      .notNull(),

    description: text("description"),

    status: varchar("status", {
      length: 20,
    })
      .notNull()
      .default("todo"),

    priority: varchar("priority", {
      length: 10,
    })
      .notNull()
      .default("medium"),

    assignedTo: varchar("assigned_to", {
      length: 255,
    }),

    startDate: date("start_date"),

    dueDate: date("due_date"),

    completedDate: date("completed_date"),

    estimatedHours: decimal("estimated_hours", {
      precision: 7,
      scale: 2,
    })
      .notNull()
      .default("0"),

    actualHours: decimal("actual_hours", {
      precision: 7,
      scale: 2,
    })
      .notNull()
      .default("0"),

    completed: boolean("completed")
      .notNull()
      .default(false),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),

  },

  (table) => ({

    projectIdx: index(
      "project_tasks_project_idx",
    ).on(table.projectId),

    statusIdx: index(
      "project_tasks_status_idx",
    ).on(table.status),

  }),
);


export const projectExpenses = pgTable(
  "project_expenses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    category: varchar("category", { length: 50 }).notNull(),
    description: text("description"),
    amount: decimal("amount", { precision: 19, scale: 4 }).notNull().default("0"),
    reference: varchar("reference", { length: 255 }),
    referenceType: varchar("reference_type", { length: 50 }),
    createdBy: uuid("created_by"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    projectIdx: index("project_expenses_project_idx").on(table.projectId),
    companyIdx: index("project_expenses_company_idx").on(table.companyId),
  }),
);
export { projectMilestones } from "./milestones.js";
export { projectAssignments } from "./assignments.js";
export { projectBudgets } from "./budgets.js";
export { projectRisks } from "./risks.js";
export { projectTimesheets } from "./timesheets.js";
