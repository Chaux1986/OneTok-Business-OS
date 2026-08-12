import { pgTable, text, timestamp, date, uuid, boolean, decimal } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { companies } from "../core/companies.js";
import { employees } from "./employees.js";

export const employeeContracts = pgTable("employee_contracts", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  employeeId: uuid("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  contractType: text("contract_type").notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date"),
  probationEndDate: date("probation_end_date"),
  position: text("position"),
  department: text("department"),
  salary: decimal("salary", { precision: 19, scale: 4 }),
  salaryFrequency: text("salary_frequency").default("monthly"),
  workingHours: text("working_hours"),
  terms: text("terms"),
  documentUrl: text("document_url"),
  status: text("status").notNull().default("active"),
  isSigned: boolean("is_signed").default(false),
  signedDate: date("signed_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const employeeContractRelations = relations(employeeContracts, ({ one }) => ({
  company: one(companies, { fields: [employeeContracts.companyId], references: [companies.id] }),
  employee: one(employees, { fields: [employeeContracts.employeeId], references: [employees.id] }),
}));
