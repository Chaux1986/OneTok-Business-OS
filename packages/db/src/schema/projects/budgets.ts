import { pgTable, uuid, varchar, text, timestamp, date, decimal, index } from "drizzle-orm/pg-core";
import { projects } from "./index.js";
import { companies } from "../core/companies.js";

export const projectBudgets = pgTable(
  "project_budgets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    category: varchar("category", { length: 100 }).notNull(),
    description: text("description"),
    plannedAmount: decimal("planned_amount", { precision: 19, scale: 4 }).notNull().default("0"),
    actualAmount: decimal("actual_amount", { precision: 19, scale: 4 }).notNull().default("0"),
    currency: varchar("currency", { length: 3 }).default("PGK"),
    fiscalYear: varchar("fiscal_year", { length: 4 }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    projectIdx: index("project_budgets_project_idx").on(table.projectId),
    companyIdx: index("project_budgets_company_idx").on(table.companyId),
  }),
);
