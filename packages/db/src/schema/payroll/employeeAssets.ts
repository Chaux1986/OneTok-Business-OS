import { pgTable, text, timestamp, date, uuid, boolean } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { companies } from "../core/companies.js";
import { employees } from "./employees.js";

export const employeeAssets = pgTable("employee_assets", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  employeeId: uuid("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
  assetName: text("asset_name").notNull(),
  assetType: text("asset_type").notNull(),
  serialNumber: text("serial_number"),
  value: text("value"),
  assignedDate: date("assigned_date").notNull(),
  returnedDate: date("returned_date"),
  condition: text("condition"),
  notes: text("notes"),
  status: text("status").notNull().default("assigned"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const employeeAssetRelations = relations(employeeAssets, ({ one }) => ({
  company: one(companies, { fields: [employeeAssets.companyId], references: [companies.id] }),
  employee: one(employees, { fields: [employeeAssets.employeeId], references: [employees.id] }),
}));
