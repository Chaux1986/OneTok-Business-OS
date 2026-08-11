import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  decimal,
  index,
} from "drizzle-orm/pg-core";

import {
  bills,
} from "./bills.js";


export const billLines = pgTable(
  "bill_lines",
  {

    id: uuid("id")
      .defaultRandom()
      .primaryKey(),


    billId: uuid("bill_id")
      .notNull()
      .references(
        () => bills.id,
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

    billIdx: index(
      "bill_lines_bill_idx",
    ).on(table.billId),

  }),
);
