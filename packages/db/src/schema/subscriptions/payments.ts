import { pgTable, uuid, varchar, decimal, timestamp, index } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    invoiceId: uuid("invoice_id"),
    amount: decimal("amount", { precision: 19, scale: 4 }).notNull().default("0"),
    method: varchar("method", { length: 50 }),
    reference: varchar("reference", { length: 255 }),
    status: varchar("status", { length: 20 }).notNull().default("pending"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("payments_company_idx").on(table.companyId),
    invoiceIdx: index("payments_invoice_idx").on(table.invoiceId),
  }),
);
