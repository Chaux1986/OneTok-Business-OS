import { pgTable, uuid, varchar, text, timestamp, date, decimal, index } from "drizzle-orm/pg-core";
import { projects } from "./index.js";
import { companies } from "../core/companies.js";

export const projectRisks = pgTable(
  "project_risks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    impact: varchar("impact", { length: 20 }).notNull().default("medium"),
    probability: varchar("probability", { length: 20 }).notNull().default("medium"),
    status: varchar("status", { length: 20 }).notNull().default("open"),
    mitigationPlan: text("mitigation_plan"),
    contingencyPlan: text("contingency_plan"),
    owner: varchar("owner", { length: 255 }),
    dueDate: date("due_date"),
    resolvedDate: date("resolved_date"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    projectIdx: index("project_risks_project_idx").on(table.projectId),
    companyIdx: index("project_risks_company_idx").on(table.companyId),
    statusIdx: index("project_risks_status_idx").on(table.status),
  }),
);
