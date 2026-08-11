import { pgTable, uuid, varchar, timestamp, decimal, index, uniqueIndex } from "drizzle-orm/pg-core";
import { projects } from "./index.js";
import { companies } from "../core/companies.js";

export const projectAssignments = pgTable(
  "project_assignments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    employeeName: varchar("employee_name", { length: 255 }).notNull(),
    employeeEmail: varchar("employee_email", { length: 255 }),
    role: varchar("role", { length: 100 }).notNull(),
    allocation: decimal("allocation", { precision: 5, scale: 2 }).default("100"),
    startDate: timestamp("start_date", { withTimezone: true }),
    endDate: timestamp("end_date", { withTimezone: true }),
    notes: varchar("notes", { length: 500 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    projectIdx: index("project_assignments_project_idx").on(table.projectId),
    companyIdx: index("project_assignments_company_idx").on(table.companyId),
  }),
);
