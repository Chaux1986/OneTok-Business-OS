import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  decimal,
  boolean,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";


export const productCategories = pgTable(
  "product_categories",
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

    name: varchar("name", { length: 255 })
      .notNull(),

    description: text("description"),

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
      "product_categories_company_idx",
    ).on(table.companyId),

    nameUnique: uniqueIndex(
      "product_categories_company_name_idx",
    ).on(
      table.companyId,
      table.name,
    ),

  }),
);
