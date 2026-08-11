import { pgTable, uuid, varchar, text, decimal, timestamp, boolean, index } from "drizzle-orm/pg-core";
import { employees } from "./employees.js";

export const allowances = pgTable("allowances", {
  id: uuid("id").defaultRandom().primaryKey(),
  employeeId: uuid("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 100 }).notNull(),
  type: varchar("type", { length: 30 }).notNull().default("fixed"),
  amount: decimal("amount", { precision: 19, scale: 4 }).notNull().default("0"),
  frequency: varchar("frequency", { length: 20 }).notNull().default("monthly"),
  isTaxable: boolean("is_taxable").notNull().default(true),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  employeeIdx: index("allowances_employee_idx").on(table.employeeId),
}));
