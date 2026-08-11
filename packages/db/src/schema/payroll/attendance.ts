import { pgTable, text, timestamp, date, boolean, uuid, time } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { companies } from "../core/companies.js";
import { employees } from "./employees.js";

export const attendance = pgTable("attendance", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  employeeId: uuid("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  clockIn: time("clock_in"),
  clockOut: time("clock_out"),
  status: text("status").notNull().default("present"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const attendanceRelations = relations(attendance, ({ one }) => ({
  company: one(companies, { fields: [attendance.companyId], references: [companies.id] }),
  employee: one(employees, { fields: [attendance.employeeId], references: [employees.id] }),
}));
