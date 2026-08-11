import {
  pgTable,
  uuid,
  varchar,
  integer,
  decimal,
  text,
  index,
} from "drizzle-orm/pg-core";

import {
  salesOrders,
} from "./salesOrders.js";

import {
  products,
} from "../inventory/products.js";


export const salesOrderLines = pgTable(
  "sales_order_lines",
  {

    id: uuid("id")
      .defaultRandom()
      .primaryKey(),

    salesOrderId: uuid("sales_order_id")
      .notNull()
      .references(
        () => salesOrders.id,
        { onDelete: "cascade" },
      ),

    productId: uuid("product_id")
      .notNull()
      .references(
        () => products.id,
        { onDelete: "restrict" },
      ),

    description: varchar("description", {
      length: 255,
    }),

    quantity: integer("quantity")
      .notNull()
      .default(1),

    unitPrice: decimal("unit_price", {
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

  },

  (table) => ({

    orderIdx: index(
      "sales_order_lines_order_idx",
    ).on(table.salesOrderId),

    productIdx: index(
      "sales_order_lines_product_idx",
    ).on(table.productId),

  }),
);
