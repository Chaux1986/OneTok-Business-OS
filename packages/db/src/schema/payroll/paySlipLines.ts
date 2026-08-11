import {
  pgTable,
  uuid,
  varchar,
  decimal,
  index,
} from "drizzle-orm/pg-core";

import {
  paySlips,
} from "./paySlips.js";


export const paySlipLines = pgTable(
  "pay_slip_lines",
  {

    id: uuid("id")
      .defaultRandom()
      .primaryKey(),


    paySlipId: uuid("pay_slip_id")
      .notNull()
      .references(
        () => paySlips.id,
        { onDelete: "cascade" },
      ),


    type: varchar("type", { length: 20 })
      .notNull(),


    category: varchar("category", {
      length: 30,
    })
      .notNull(),


    name: varchar("name", { length: 100 })
      .notNull(),


    amount: decimal("amount", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    rate: decimal("rate", {
      precision: 5,
      scale: 2,
    })
      .default("0"),


    hours: decimal("hours", {
      precision: 5,
      scale: 2,
    })
      .default("0"),


  },

  (table) => ({

    paySlipIdx: index(
      "pay_slip_lines_pay_slip_idx",
    ).on(table.paySlipId),

  }),
);
