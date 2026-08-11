import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  decimal,
  index,
} from "drizzle-orm/pg-core";

import {
  quotes,
} from "./quotes.js";


export const quoteLines = pgTable(
  "quote_lines",
  {

    id: uuid("id")
      .defaultRandom()
      .primaryKey(),


    quoteId: uuid("quote_id")
      .notNull()
      .references(
        () => quotes.id,
        { onDelete: "cascade" },
      ),


    description: varchar("description", {
      length: 500,
    })
      .notNull(),


    quantity: decimal("quantity", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("1"),


    unitPrice: decimal("unit_price", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    discount: decimal("discount", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    taxRate: decimal("tax_rate", {
      precision: 5,
      scale: 2,
    })
      .notNull()
      .default("10"),


    subtotal: decimal("subtotal", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    taxAmount: decimal("tax_amount", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    total: decimal("total", {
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

    quoteIdx: index(
      "quote_lines_quote_idx",
    ).on(table.quoteId),

  }),
);
