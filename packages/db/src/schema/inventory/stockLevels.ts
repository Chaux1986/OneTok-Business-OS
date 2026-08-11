import {
  pgTable,
  uuid,
  varchar,
  integer,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";

import {
  products,
} from "./products.js";

import {
  branches,
} from "../core/branches.js";


export const stockLevels = pgTable(
  "stock_levels",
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

    productId: uuid("product_id")
      .notNull()
      .references(
        () => products.id,
        { onDelete: "cascade" },
      ),

    branchId: uuid("branch_id")
      .notNull()
      .references(
        () => branches.id,
        { onDelete: "cascade" },
      ),

    quantity: integer("quantity")
      .notNull()
      .default(0),

    reservedQuantity: integer("reserved_quantity")
      .notNull()
      .default(0),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),

  },

  (table) => ({

    companyIdx: index(
      "stock_levels_company_idx",
    ).on(table.companyId),

    productIdx: index(
      "stock_levels_product_idx",
    ).on(table.productId),

    branchIdx: index(
      "stock_levels_branch_idx",
    ).on(table.branchId),

    uniqueProductBranch: uniqueIndex(
      "stock_levels_product_branch_idx",
    ).on(
      table.productId,
      table.branchId,
    ),

  }),
);
