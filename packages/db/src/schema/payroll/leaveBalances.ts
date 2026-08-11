import { pgTable, uuid, varchar, decimal, timestamp, index, uniqueIndex } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";
import { employees } from "./employees.js";

export const leaveBalances = pgTable("leave_balances", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  employeeId: uuid("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  leaveType: varchar("leave_type", { length: 30 }).notNull(),
  totalEntitlement: decimal("total_entitlement", { precision: 6, scale: 1 }).notNull().default("0"),
  used: decimal("used", { precision: 6, scale: 1 }).notNull().default("0"),
  year: varchar("year", { length: 4 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  companyIdx: index("leave_balances_company_idx").on(table.companyId),
  employeeIdx: index("leave_balances_employee_idx").on(table.employeeId),
  employeeYearTypeIdx: uniqueIndex("leave_balances_employee_year_type_idx").on(table.employeeId, table.year, table.leaveType),
}));
