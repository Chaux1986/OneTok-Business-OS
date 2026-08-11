import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  decimal,
  integer,
  index,
} from "drizzle-orm/pg-core";

import {
  invoices,
} from "./invoices.js";


export const invoiceLines = pgTable(
  "invoice_lines",
  {

    id: uuid("id")
      .defaultRandom()
      .primaryKey(),


    invoiceId: uuid("invoice_id")
      .notNull()
      .references(
        () => invoices.id,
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

    invoiceIdx: index(
      "invoice_lines_invoice_idx",
    ).on(table.invoiceId),

  }),
);
