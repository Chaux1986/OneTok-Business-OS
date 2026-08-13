import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  timestamp,
  index,
  check,
} from "drizzle-orm/pg-core";

import {
  sql,
} from "drizzle-orm";

import {
  companies,
} from "../core/companies.js";

import {
  products,
} from "./products.js";

import {
  branches,
} from "../core/branches.js";

import {
  users,
} from "../core/users.js";


export const stockMovements = pgTable(
  "stock_movements",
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

    type: varchar("type", {
      length: 20,
    })
      .notNull(),

    quantity: integer("quantity")
      .notNull(),

    referenceType: varchar("reference_type", {
      length: 50,
    }),

    referenceId: uuid("reference_id"),

    notes: text("notes"),

    createdBy: uuid("created_by")
      .notNull()
      .references(
        () => users.id,
      ),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),

  },

  (table) => ({

    companyIdx: index(
      "stock_movements_company_idx",
    ).on(table.companyId),

    productIdx: index(
      "stock_movements_product_idx",
    ).on(table.productId),

    branchIdx: index(
      "stock_movements_branch_idx",
    ).on(table.branchId),

    typeIdx: index(
      "stock_movements_type_idx",
    ).on(table.type),

    typeCheck: check(
      "stock_movements_type_check",
      sql`${table.type} IN ('in', 'out', 'adjustment', 'transfer')`,
    ),

  }),
);
