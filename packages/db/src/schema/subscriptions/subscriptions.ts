import { pgTable, uuid, timestamp, varchar, index, check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { companies } from "../core/companies.js";
import { subscriptionPlans } from "./plans.js";

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    planId: uuid("plan_id").references(() => subscriptionPlans.id, { onDelete: "set null" }),
    status: varchar("status", { length: 20 }).notNull().default("active"),
    startDate: timestamp("start_date", { withTimezone: true }),
    renewDate: timestamp("renew_date", { withTimezone: true }),
    cancelDate: timestamp("cancel_date", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("subscriptions_company_idx").on(table.companyId),
    statusIdx: index("subscriptions_status_idx").on(table.status),
    statusCheck: check("subscriptions_status_check", sql`${table.status} IN ('active', 'paused', 'cancelled', 'expired')`),
  }),
);
