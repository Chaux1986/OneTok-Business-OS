import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  boolean,
  index,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";

export const profitCenters = pgTable(
  "profit_centers",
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

    code: varchar("code", { length: 20 })
      .notNull(),

    name: varchar("name", { length: 255 })
      .notNull(),

    description: text("description"),

    isActive: boolean("is_active")
      .notNull()
      .default(true),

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
      "profit_centers_company_idx",
    ).on(table.companyId),

    codeUnique: index(
      "profit_centers_company_code_idx",
    ).on(table.companyId, table.code),
  }),
);
