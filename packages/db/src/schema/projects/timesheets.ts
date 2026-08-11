import { pgTable, uuid, varchar, text, timestamp, date, decimal, index } from "drizzle-orm/pg-core";
import { projects } from "./index.js";
import { companies } from "../core/companies.js";

export const projectTimesheets = pgTable(
  "project_timesheets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    employeeName: varchar("employee_name", { length: 255 }).notNull(),
    taskDescription: text("task_description"),
    date: date("date").notNull(),
    hours: decimal("hours", { precision: 5, scale: 2 }).notNull().default("0"),
    overtimeHours: decimal("overtime_hours", { precision: 5, scale: 2 }).notNull().default("0"),
    status: varchar("status", { length: 20 }).notNull().default("draft"),
    approvedBy: varchar("approved_by", { length: 255 }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    projectIdx: index("project_timesheets_project_idx").on(table.projectId),
    companyIdx: index("project_timesheets_company_idx").on(table.companyId),
    statusIdx: index("project_timesheets_status_idx").on(table.status),
  }),
);
