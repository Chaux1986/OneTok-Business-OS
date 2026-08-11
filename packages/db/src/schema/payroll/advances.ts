import { pgTable, uuid, varchar, text, decimal, timestamp, date, index } from "drizzle-orm/pg-core";
import { employees } from "./employees.js";

export const salaryAdvances = pgTable("salary_advances", {
  id: uuid("id").defaultRandom().primaryKey(),
  employeeId: uuid("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  amount: decimal("amount", { precision: 19, scale: 4 }).notNull().default("0"),
  requestDate: date("request_date").notNull(),
  repaymentDate: date("repayment_date"),
  repaymentInstallments: decimal("repayment_installments", { precision: 3, scale: 0 }).default("1"),
  installmentAmount: decimal("installment_amount", { precision: 19, scale: 4 }).default("0"),
  outstandingBalance: decimal("outstanding_balance", { precision: 19, scale: 4 }).default("0"),
  reason: text("reason"),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  approvedBy: uuid("approved_by"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  employeeIdx: index("salary_advances_employee_idx").on(table.employeeId),
}));
