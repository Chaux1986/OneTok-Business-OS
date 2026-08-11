import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  jsonb,
  index,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";

export const forecasts = pgTable(
  "forecasts",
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

    type: varchar("type", { length: 30 })
      .notNull()
      .default("revenue"),

    fiscalYear: varchar("fiscal_year", { length: 4 })
      .notNull(),

    method: varchar("method", { length: 30 })
      .notNull()
      .default("linear"),

    status: varchar("status", { length: 20 })
      .notNull()
      .default("draft"),

    description: text("description"),

    parameters: jsonb("parameters"),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },

  (table) => ({
    companyIdx: index(
      "forecasts_company_idx",
    ).on(table.companyId),
  }),
);
