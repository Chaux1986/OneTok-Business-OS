import { pgTable, uuid, varchar, text, timestamp, index } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";

export const integrationLogs = pgTable(
  "integration_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    integrationId: uuid("integration_id"),
    direction: varchar("direction", { length: 10 }).notNull().default("outbound"),
    status: varchar("status", { length: 20 }).notNull().default("success"),
    message: text("message"),
    ranAt: timestamp("ran_at", { withTimezone: true }).defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("integration_logs_company_idx").on(table.companyId),
    integrationIdx: index("integration_logs_integration_idx").on(table.integrationId),
  }),
);
