import { pgTable, uuid, varchar, text, decimal, timestamp, date, boolean, index } from "drizzle-orm/pg-core";
import { employees } from "./employees.js";

export const employeeLoans = pgTable("employee_loans", {
  id: uuid("id").defaultRandom().primaryKey(),
  employeeId: uuid("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  loanType: varchar("loan_type", { length: 30 }).notNull().default("personal"),
  principalAmount: decimal("principal_amount", { precision: 19, scale: 4 }).notNull().default("0"),
  outstandingBalance: decimal("outstanding_balance", { precision: 19, scale: 4 }).notNull().default("0"),
  interestRate: decimal("interest_rate", { precision: 5, scale: 2 }).default("0"),
  installmentAmount: decimal("installment_amount", { precision: 19, scale: 4 }).notNull().default("0"),
  totalInstallments: decimal("total_installments", { precision: 5, scale: 0 }).notNull().default("1"),
  installmentsPaid: decimal("installments_paid", { precision: 5, scale: 0 }).notNull().default("0"),
  startDate: date("start_date").notNull(),
  endDate: date("end_date"),
  status: varchar("status", { length: 20 }).notNull().default("active"),
  notes: text("notes"),
  approvedBy: uuid("approved_by"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  employeeIdx: index("employee_loans_employee_idx").on(table.employeeId),
}));
