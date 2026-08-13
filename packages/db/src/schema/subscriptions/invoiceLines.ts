import { pgTable, uuid, varchar, decimal, timestamp, index } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";
import { billingInvoices } from "./invoices.js";

export const billingInvoiceLines = pgTable(
  "billing_invoice_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    invoiceId: uuid("invoice_id").notNull().references(() => billingInvoices.id, { onDelete: "cascade" }),
    subscriptionId: uuid("subscription_id"),
    description: varchar("description", { length: 255 }).notNull(),
    quantity: decimal("quantity", { precision: 19, scale: 4 }).notNull().default("1"),
    unitPrice: decimal("unit_price", { precision: 19, scale: 4 }).notNull().default("0"),
    amount: decimal("amount", { precision: 19, scale: 4 }).notNull().default("0"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("billing_invoice_lines_company_idx").on(table.companyId),
    invoiceIdx: index("billing_invoice_lines_invoice_idx").on(table.invoiceId),
  }),
);
