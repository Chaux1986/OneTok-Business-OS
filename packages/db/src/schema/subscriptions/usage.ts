import { pgTable, uuid, varchar, decimal, timestamp, index } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";
import { subscriptions } from "./subscriptions.js";

export const usageRecords = pgTable(
  "usage_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    subscriptionId: uuid("subscription_id").references(() => subscriptions.id, { onDelete: "set null" }),
    metric: varchar("metric", { length: 100 }).notNull(),
    quantity: decimal("quantity", { precision: 19, scale: 4 }).notNull().default("0"),
    period: varchar("period", { length: 20 }),
    recordedAt: timestamp("recorded_at", { withTimezone: true }).defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("usage_records_company_idx").on(table.companyId),
    subscriptionIdx: index("usage_records_subscription_idx").on(table.subscriptionId),
  }),
);
