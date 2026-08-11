import { pgTable, uuid, varchar, text, decimal, timestamp, date, boolean } from "drizzle-orm/pg-core";

export const ircTaxRecords = pgTable("irc_tax_records", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull(),
  filingPeriod: varchar("filing_period", { length: 10 }).notNull(),
  filingYear: varchar("filing_year", { length: 4 }).notNull(),
  taxType: varchar("tax_type", { length: 20 }).notNull().default("SWT"),
  totalTaxable: decimal("total_taxable", { precision: 19, scale: 4 }).notNull().default("0"),
  totalTaxPaid: decimal("total_tax_paid", { precision: 19, scale: 4 }).notNull().default("0"),
  totalPenalties: decimal("total_penalties", { precision: 19, scale: 4 }).default("0"),
  filingDate: date("filing_date"),
  dueDate: date("due_date"),
  status: varchar("status", { length: 20 }).notNull().default("draft"),
  notes: text("notes"),
  submittedBy: uuid("submitted_by"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});
