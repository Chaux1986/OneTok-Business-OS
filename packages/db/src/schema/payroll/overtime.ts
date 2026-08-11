import { pgTable, uuid, varchar, text, decimal, timestamp, date, index } from "drizzle-orm/pg-core";
import { employees } from "./employees.js";

export const overtime = pgTable("overtime", {
  id: uuid("id").defaultRandom().primaryKey(),
  employeeId: uuid("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  hours: decimal("hours", { precision: 5, scale: 2 }).notNull().default("0"),
  rateMultiplier: decimal("rate_multiplier", { precision: 3, scale: 1 }).notNull().default("1.5"),
  type: varchar("type", { length: 30 }).notNull().default("time_and_half"),
  description: text("description"),
  approvedBy: uuid("approved_by"),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  employeeIdx: index("overtime_employee_idx").on(table.employeeId),
  dateIdx: index("overtime_date_idx").on(table.date),
}));
