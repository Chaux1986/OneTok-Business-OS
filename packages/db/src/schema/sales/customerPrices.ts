import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  decimal,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";

import {
  customers,
} from "./customers.js";

import {
  products,
} from "../inventory/products.js";

import {
  users,
} from "../core/users.js";


export const customerPrices = pgTable(
  "customer_prices",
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


    customerId: uuid("customer_id")
      .notNull()
      .references(
        () => customers.id,
        { onDelete: "cascade" },
      ),


    productId: uuid("product_id")
      .notNull()
      .references(
        () => products.id,
        { onDelete: "cascade" },
      ),


    unitPrice: decimal("unit_price", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    currency: varchar("currency", { length: 3 })
      .default("PGK"),


    minQuantity: decimal("min_quantity", {
      precision: 10,
      scale: 0,
    })
      .default("1"),


    createdBy: uuid("created_by")
      .references(
        () => users.id,
        { onDelete: "set null" },
      ),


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
      "customer_prices_company_idx",
    ).on(table.companyId),

    customerIdx: index(
      "customer_prices_customer_idx",
    ).on(table.customerId),

    productIdx: index(
      "customer_prices_product_idx",
    ).on(table.productId),

    customerProductUnique: uniqueIndex(
      "customer_prices_customer_product_idx",
    ).on(
      table.companyId,
      table.customerId,
      table.productId,
    ),

  }),
);
