import { pgTable, uuid, varchar, decimal, date, timestamp, index } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";

export const billingInvoices = pgTable(
  "billing_invoices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    subscriptionId: uuid("subscription_id"),
    number: varchar("number", { length: 50 }),
    amount: decimal("amount", { precision: 19, scale: 4 }).notNull().default("0"),
    status: varchar("status", { length: 20 }).notNull().default("pending"),
    dueDate: date("due_date"),
    issuedDate: date("issued_date"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("billing_invoices_company_idx").on(table.companyId),
    statusIdx: index("billing_invoices_status_idx").on(table.status),
  }),
);
