import { pgTable, uuid, varchar, timestamp, jsonb, index, check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { companies } from "../core/companies.js";
import { users } from "../core/users.js";
import { workflows } from "./workflows.js";
import { workflowSteps } from "./steps.js";

export const workflowRuns = pgTable(
  "workflow_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    workflowId: uuid("workflow_id").notNull().references(() => workflows.id, { onDelete: "cascade" }),
    entityType: varchar("entity_type", { length: 50 }).notNull(),
    entityId: uuid("entity_id").notNull(),
    currentStepId: uuid("current_step_id").references(() => workflowSteps.id, { onDelete: "set null" }),
    status: varchar("status", { length: 20 }).notNull().default("running"),
    stepHistory: jsonb("step_history").notNull().default(sql`'[]'::jsonb`),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("workflow_runs_company_idx").on(table.companyId),
    workflowIdx: index("workflow_runs_workflow_idx").on(table.workflowId),
    entityIdx: index("workflow_runs_entity_idx").on(table.entityType, table.entityId),
    statusIdx: index("workflow_runs_status_idx").on(table.status),
    statusCheck: check(
      "workflow_runs_status_check",
      sql`${table.status} IN ('running', 'waiting_approval', 'completed', 'cancelled', 'failed')`,
    ),
  }),
);
