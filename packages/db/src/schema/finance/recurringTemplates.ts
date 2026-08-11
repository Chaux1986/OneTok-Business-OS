import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  date,
  jsonb,
  integer,
  index,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";


export const recurringTemplates = pgTable(
  "recurring_templates",
  {
    id: uuid("id")
      .defaultRandom()
      .primaryKey(),

    companyId: uuid("company_id")
      .notNull()
      .references(
        () => companies.id,
        { onDelete: "cascade" },
      ),

    name: varchar("name", { length: 255 })
      .notNull(),

    description: text("description"),

    type: varchar("type", { length: 50 })
      .notNull()
      .default("general"),

    frequency: varchar("frequency", { length: 20 })
      .notNull()
      .default("monthly"),

    interval: integer("interval")
      .notNull()
      .default(1),

    dayOfMonth: integer("day_of_month"),

    dayOfWeek: integer("day_of_week"),

    month: integer("month"),

    startDate: date("start_date")
      .notNull(),

    endDate: date("end_date"),

    nextDate: date("next_date")
      .notNull(),

    lastDate: date("last_date"),

    status: varchar("status", { length: 20 })
      .notNull()
      .default("active"),

    reference: varchar("reference", { length: 255 }),

    lines: jsonb("lines")
      .notNull()
      .$type<{ accountId: string; description?: string; debit: string; credit: string }[]>(),

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),

    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("rt_company_idx").on(table.companyId),
    index("rt_next_date_idx").on(table.nextDate),
    index("rt_status_idx").on(table.status),
  ],
);
