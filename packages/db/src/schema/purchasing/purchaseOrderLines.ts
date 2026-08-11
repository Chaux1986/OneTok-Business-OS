import {
  pgTable,
  uuid,
  varchar,
  integer,
  decimal,
  index,
} from "drizzle-orm/pg-core";

import {
  purchaseOrders,
} from "./purchaseOrders.js";

import {
  products,
} from "../inventory/products.js";


export const purchaseOrderLines = pgTable(
  "purchase_order_lines",
  {

    id: uuid("id")
      .defaultRandom()
      .primaryKey(),

    purchaseOrderId: uuid("purchase_order_id")
      .notNull()
      .references(
        () => purchaseOrders.id,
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
      "purchase_order_lines_order_idx",
    ).on(table.purchaseOrderId),

    productIdx: index(
      "purchase_order_lines_product_idx",
    ).on(table.productId),

  }),
);
