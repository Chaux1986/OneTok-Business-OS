import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  date,
  decimal,
  index,
  uniqueIndex,
  check,
} from "drizzle-orm/pg-core";

import {
  sql,
} from "drizzle-orm";

import {
  companies,
} from "../core/companies.js";

import {
  suppliers,
} from "../purchasing/suppliers.js";

import {
  users,
} from "../core/users.js";

import {
  bills,
} from "./bills.js";


export const purchaseOrders = pgTable(
  "purchase_orders",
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

    supplierId: uuid("supplier_id")
      .notNull()
      .references(
        () => suppliers.id,
        { onDelete: "restrict" },
      ),

    number: varchar("number", { length: 50 })
      .notNull(),

    date: date("date")
      .notNull(),

    status: varchar("status", {
      length: 20,
    })
      .notNull()
      .default("draft"),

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

    currency: varchar("currency", {
      length: 3,
    })
      .default("PGK"),

    description: text("description"),

    reference: varchar("reference", {
      length: 255,
    }),

    billId: uuid("bill_id")
      .references(
        () => bills.id,
        { onDelete: "set null" },
      ),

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
      "purchase_orders_company_idx",
    ).on(table.companyId),

    supplierIdx: index(
      "purchase_orders_supplier_idx",
    ).on(table.supplierId),

    statusIdx: index(
      "purchase_orders_status_idx",
    ).on(table.status),

    numberUnique: uniqueIndex(
      "purchase_orders_company_number_idx",
    ).on(
      table.companyId,
      table.number,
    ),

    statusCheck: check(
      "purchase_orders_status_check",
      sql`${table.status} IN ('draft', 'confirmed', 'cancelled')`,
    ),

  }),
);
