import { pgTable, uuid, varchar, text, decimal, timestamp, boolean, index } from "drizzle-orm/pg-core";
import { employees } from "./employees.js";
import { companies } from "../core/companies.js";

export const deductions = pgTable("deductions", {
  id: uuid("id").defaultRandom().primaryKey(),
  employeeId: uuid("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 100 }).notNull(),
  type: varchar("type", { length: 30 }).notNull().default("fixed"),
  amount: decimal("amount", { precision: 19, scale: 4 }).notNull().default("0"),
  rate: decimal("rate", { precision: 5, scale: 2 }).default("0"),
  frequency: varchar("frequency", { length: 20 }).notNull().default("monthly"),
  isMandatory: boolean("is_mandatory").notNull().default(false),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  employeeIdx: index("deductions_employee_idx").on(table.employeeId),
}));

export const deductionTypes = pgTable("deduction_types", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),  name: varchar("name", { length: 100 }).notNull(),
  category: varchar("category", { length: 30 }).notNull(),
  isMandatory: boolean("is_mandatory").notNull().default(false),
  isPercentage: boolean("is_percentage").notNull().default(false),
  defaultRate: decimal("default_rate", { precision: 5, scale: 2 }).default("0"),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});
