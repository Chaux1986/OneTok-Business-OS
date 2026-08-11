import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  date,
  decimal,
  boolean,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";

import {
  users,
} from "../core/users.js";


export const discounts = pgTable(
  "discounts",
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


    discountType: varchar("discount_type", { length: 30 })
      .notNull()
      .default("percentage"),


    value: decimal("value", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    appliesTo: varchar("applies_to", { length: 30 })
      .default("all"),


    customerGroupId: uuid("customer_group_id"),


    productId: uuid("product_id"),


    minQuantity: decimal("min_quantity", {
      precision: 10,
      scale: 0,
    }),


    maxDiscount: decimal("max_discount", {
      precision: 19,
      scale: 4,
    }),


    isActive: boolean("is_active")
      .notNull()
      .default(true),


    startDate: date("start_date"),


    endDate: date("end_date"),


    priority: decimal("priority", {
      precision: 5,
      scale: 0,
    })
      .notNull()
      .default("0"),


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
      "discounts_company_idx",
    ).on(table.companyId),

    statusIdx: index(
      "discounts_active_idx",
    ).on(table.isActive),

  }),
);
