import { pgTable, uuid, varchar, text, decimal, timestamp, boolean, index } from "drizzle-orm/pg-core";
import { employees } from "./employees.js";
import { companies } from "../core/companies.js";

export const superFunds = pgTable("super_funds", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  code: varchar("code", { length: 20 }).notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  defaultRate: decimal("default_rate", { precision: 5, scale: 2 }).notNull().default("6"),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const employeeSuperFunds = pgTable("employee_super_funds", {
  id: uuid("id").defaultRandom().primaryKey(),
  employeeId: uuid("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  superFundId: uuid("super_fund_id").notNull().references(() => superFunds.id, { onDelete: "cascade" }),
  membershipNumber: varchar("membership_number", { length: 50 }),
  contributionRate: decimal("contribution_rate", { precision: 5, scale: 2 }).notNull().default("6"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  employeeIdx: index("employee_super_funds_employee_idx").on(table.employeeId),
}));
