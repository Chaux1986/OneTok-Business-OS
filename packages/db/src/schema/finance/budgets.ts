import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  index,
} from "drizzle-orm/pg-core";

import { companies } from "../core/companies.js";

export const budgets = pgTable("budgets", {
  id: uuid("id")
    .defaultRandom()
    .primaryKey(),

  companyId: uuid("company_id")
    .notNull()
    .references(() => companies.id, { onDelete: "cascade" }),

  name: varchar("name", { length: 255 })
    .notNull(),

  fiscalYear: varchar("fiscal_year", { length: 4 })
    .notNull(),

  status: varchar("status", { length: 20 })
    .notNull()
    .default("draft"),

  description: varchar("description", { length: 500 }),

  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),

  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
}, (table) => ({
  companyIdx: index("budgets_company_idx").on(table.companyId),
}));
