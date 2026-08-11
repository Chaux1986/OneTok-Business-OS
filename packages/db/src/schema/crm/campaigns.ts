import { pgTable, uuid, varchar, text, timestamp, date, decimal, integer, index } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";

export const campaigns = pgTable(
  "campaigns",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    type: varchar("type", { length: 20 }).notNull().default("email"),
    status: varchar("status", { length: 20 }).notNull().default("draft"),
    startDate: date("start_date"),
    endDate: date("end_date"),
    budget: decimal("budget", { precision: 19, scale: 4 }).notNull().default("0"),
    segmentId: uuid("segment_id"),
    targetCount: integer("target_count").notNull().default(0),
    results: text("results"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("campaigns_company_idx").on(table.companyId),
    statusIdx: index("campaigns_status_idx").on(table.status),
  }),
);
