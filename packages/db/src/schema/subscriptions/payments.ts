import { pgTable, uuid, varchar, decimal, timestamp, index, check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { companies } from "../core/companies.js";
import { billingInvoices } from "./invoices.js";
import { journalEntries } from "../finance/journalEntries.js";

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    invoiceId: uuid("invoice_id").references(() => billingInvoices.id, { onDelete: "set null" }),
    amount: decimal("amount", { precision: 19, scale: 4 }).notNull().default("0"),
    method: varchar("method", { length: 50 }),
    reference: varchar("reference", { length: 255 }),
    status: varchar("status", { length: 20 }).notNull().default("pending"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    journalEntryId: uuid("journal_entry_id").references(() => journalEntries.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("payments_company_idx").on(table.companyId),
    invoiceIdx: index("payments_invoice_idx").on(table.invoiceId),
    statusCheck: check("payments_status_check", sql`${table.status} IN ('pending', 'completed', 'failed', 'refunded')`),
  }),
);
