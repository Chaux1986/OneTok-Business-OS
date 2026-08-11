import { pgTable, uuid, text, timestamp, index } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";
import { workflows } from "./workflows.js";
import { workflowSteps } from "./steps.js";

export const workflowTransitions = pgTable(
  "workflow_transitions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    workflowId: uuid("workflow_id").references(() => workflows.id, { onDelete: "cascade" }),
    fromStepId: uuid("from_step_id").references(() => workflowSteps.id, { onDelete: "cascade" }),
    toStepId: uuid("to_step_id").references(() => workflowSteps.id, { onDelete: "cascade" }),
    condition: text("condition"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("workflow_transitions_company_idx").on(table.companyId),
    workflowIdx: index("workflow_transitions_workflow_idx").on(table.workflowId),
  }),
);
