import {
  pgTable, uuid, varchar, text, timestamp, date, decimal, integer, boolean, index,
} from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";
import { employees } from "./employees.js";
import { projects } from "../projects/index.js";

export const timesheets = pgTable(
  "timesheets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    employeeId: uuid("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
    projectId: uuid("project_id").references(() => projects.id, { onDelete: "set null" }),
    date: date("date").notNull(),
    startTime: varchar("start_time", { length: 5 }),
    endTime: varchar("end_time", { length: 5 }),
    breakDuration: integer("break_duration").default(0),
    totalHours: decimal("total_hours", { precision: 5, scale: 2 }).notNull().default("0"),
    description: text("description"),
    status: varchar("status", { length: 20 }).notNull().default("draft"),
    approvedBy: uuid("approved_by"),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("timesheets_company_idx").on(table.companyId),
    employeeIdx: index("timesheets_employee_idx").on(table.employeeId),
    dateIdx: index("timesheets_date_idx").on(table.date),
  }),
);
