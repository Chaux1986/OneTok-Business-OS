import {
  pgTable,
  uuid,
  varchar,
  decimal,
  timestamp,
  index,
} from "drizzle-orm/pg-core";

import {
  forecasts,
} from "./forecasts.js";

import {
  accounts,
} from "./accounts.js";

export const forecastLines = pgTable(
  "forecast_lines",
  {
    id: uuid("id")
      .defaultRandom()
      .primaryKey(),

    forecastId: uuid("forecast_id")
      .notNull()
      .references(
        () => forecasts.id,
        { onDelete: "cascade" },
      ),

    accountId: uuid("account_id")
      .notNull()
      .references(
        () => accounts.id,
        { onDelete: "restrict" },
      ),

    month: varchar("month", { length: 2 })
      .notNull(),

    amount: decimal("amount", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },

  (table) => ({
    forecastIdx: index(
      "forecast_lines_forecast_idx",
    ).on(table.forecastId),

    accountIdx: index(
      "forecast_lines_account_idx",
    ).on(table.accountId),
  }),
);
