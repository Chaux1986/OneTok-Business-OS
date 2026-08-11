import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  decimal,
  boolean,
  integer,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";

import {
  productCategories,
} from "./productCategories.js";


export const products = pgTable(
  "products",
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

    categoryId: uuid("category_id")
      .references(
        () => productCategories.id,
        { onDelete: "set null" },
      ),

    sku: varchar("sku", { length: 50 })
      .notNull(),

    name: varchar("name", { length: 255 })
      .notNull(),

    description: text("description"),

    type: varchar("type", {
      length: 20,
    })
      .notNull()
      .default("inventory"),

    unit: varchar("unit", {
      length: 20,
    })
      .notNull()
      .default("each"),

    costPrice: decimal("cost_price", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),

    sellPrice: decimal("sell_price", {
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

    minStock: integer("min_stock")
      .notNull()
      .default(0),

    reorderPoint: integer("reorder_point")
      .notNull()
      .default(0),

    barcode: varchar("barcode", { length: 100 }),
    trackBatch: integer("track_batch").notNull().default(0),
    trackSerial: integer("track_serial").notNull().default(0),

    isActive: boolean("is_active")
      .notNull()
      .default(true),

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
      "products_company_idx",
    ).on(table.companyId),

    skuUnique: uniqueIndex(
      "products_company_sku_idx",
    ).on(
      table.companyId,
      table.sku,
    ),

    categoryIdx: index(
      "products_category_idx",
    ).on(table.categoryId),

  }),
);
