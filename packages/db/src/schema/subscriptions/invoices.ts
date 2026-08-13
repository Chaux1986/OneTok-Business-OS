import { pgTable, uuid, varchar, decimal, date, timestamp, index, check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { companies } from "../core/companies.js";
import { subscriptions } from "./subscriptions.js";
import { journalEntries } from "../finance/journalEntries.js";

export const billingInvoices = pgTable(
  "billing_invoices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    subscriptionId: uuid("subscription_id").references(() => subscriptions.id, { onDelete: "set null" }),
    number: varchar("number", { length: 50 }),
    billingPeriod: varchar("billing_period", { length: 20 }),
    amount: decimal("amount", { precision: 19, scale: 4 }).notNull().default("0"),
    status: varchar("status", { length: 20 }).notNull().default("pending"),
    dueDate: date("due_date"),
    issuedDate: date("issued_date"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    journalEntryId: uuid("journal_entry_id").references(() => journalEntries.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("billing_invoices_company_idx").on(table.companyId),
    statusIdx: index("billing_invoices_status_idx").on(table.status),
    statusCheck: check("billing_invoices_status_check", sql`${table.status} IN ('pending', 'paid', 'overdue', 'voided', 'cancelled')`),
  }),
);
