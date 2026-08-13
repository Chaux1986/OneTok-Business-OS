import { pgTable, uuid, varchar, text, timestamp, index } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";
import { workflowRuns } from "./workflowRuns.js";

export const workflowApprovalRequests = pgTable(
  "workflow_approval_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    runId: uuid("run_id").references(() => workflowRuns.id, { onDelete: "cascade" }),
    entityType: varchar("entity_type", { length: 50 }),
    entityId: uuid("entity_id"),
    requestedBy: varchar("requested_by", { length: 255 }),
    approverName: varchar("approver_name", { length: 255 }),
    status: varchar("status", { length: 20 }).notNull().default("pending"),
    priority: varchar("priority", { length: 10 }).notNull().default("medium"),
    dueDate: timestamp("due_date", { withTimezone: true }),
    comments: text("comments"),
    decidedBy: varchar("decided_by", { length: 255 }),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("workflow_approval_requests_company_idx").on(table.companyId),
    statusIdx: index("workflow_approval_requests_status_idx").on(table.status),
  }),
);
