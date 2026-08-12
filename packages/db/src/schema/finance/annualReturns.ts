import { pgTable, uuid, varchar, text, decimal, timestamp, date } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";
import { users } from "../core/users.js";

export const annualReturns = pgTable("annual_returns", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  returnYear: varchar("return_year", { length: 4 }).notNull(),
  returnType: varchar("return_type", { length: 30 }).notNull().default("annual_tax"),
  totalRevenue: decimal("total_revenue", { precision: 19, scale: 4 }).default("0"),
  totalExpenses: decimal("total_expenses", { precision: 19, scale: 4 }).default("0"),
  taxableIncome: decimal("taxable_income", { precision: 19, scale: 4 }).default("0"),
  taxLiability: decimal("tax_liability", { precision: 19, scale: 4 }).default("0"),
  taxPaid: decimal("tax_paid", { precision: 19, scale: 4 }).default("0"),
  balanceDue: decimal("balance_due", { precision: 19, scale: 4 }).default("0"),
  status: varchar("status", { length: 20 }).notNull().default("draft"),
  filingDate: date("filing_date"),
  dueDate: date("due_date"),
  submittedBy: uuid("submitted_by").references(() => users.id, { onDelete: "set null" }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});
