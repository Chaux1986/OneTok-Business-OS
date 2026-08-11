import {
  pgTable,
  uuid,
  varchar,
  decimal,
  timestamp,
  index,
  uniqueIndex,
  boolean,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";


export const exchangeRates = pgTable(
  "exchange_rates",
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

    fromCurrency: varchar("from_currency", { length: 3 })
      .notNull(),

    toCurrency: varchar("to_currency", { length: 3 })
      .notNull(),

    rate: decimal("rate", {
      precision: 19,
      scale: 8,
    })
      .notNull(),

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
      "exchange_rates_company_idx",
    ).on(table.companyId),

    companyPairUnique: uniqueIndex(
      "exchange_rates_company_pair_unique",
    ).on(
      table.companyId,
      table.fromCurrency,
      table.toCurrency,
    ),

  }),
);
