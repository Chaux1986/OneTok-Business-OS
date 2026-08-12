import { pgTable, uuid, varchar, text, decimal, timestamp, date, boolean } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";
import { suppliers } from "../purchasing/suppliers.js";

export const withholdingTaxRecords = pgTable("withholding_tax_records", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  supplierId: uuid("supplier_id").references(() => suppliers.id, { onDelete: "set null" }),
  recipientName: varchar("recipient_name", { length: 100 }),
  recipientTaxNumber: varchar("recipient_tax_number", { length: 50 }),
  invoiceNumber: varchar("invoice_number", { length: 50 }),
  grossAmount: decimal("gross_amount", { precision: 19, scale: 4 }).notNull().default("0"),
  whtRate: decimal("wht_rate", { precision: 5, scale: 2 }).notNull().default("0"),
  whtAmount: decimal("wht_amount", { precision: 19, scale: 4 }).notNull().default("0"),
  netAmount: decimal("net_amount", { precision: 19, scale: 4 }).notNull().default("0"),
  transactionDate: date("transaction_date"),
  filingPeriod: varchar("filing_period", { length: 10 }),
  status: varchar("status", { length: 20 }).notNull().default("active"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});
