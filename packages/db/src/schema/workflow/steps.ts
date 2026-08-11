import { pgTable, uuid, varchar, text, timestamp, integer, boolean, index } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";
import { workflows } from "./workflows.js";

export const workflowSteps = pgTable(
  "workflow_steps",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    workflowId: uuid("workflow_id").references(() => workflows.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 255 }).notNull(),
    stepOrder: integer("step_order").notNull().default(0),
    actionType: varchar("action_type", { length: 50 }),
    config: text("config"),
    isActive: boolean("is_active").default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("workflow_steps_company_idx").on(table.companyId),
    workflowIdx: index("workflow_steps_workflow_idx").on(table.workflowId),
  }),
);
