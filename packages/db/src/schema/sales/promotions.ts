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


export const promotions = pgTable(
  "promotions",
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


    code: varchar("code", { length: 50 })
      .notNull(),


    name: varchar("name", { length: 255 })
      .notNull(),


    description: text("description"),


    type: varchar("type", { length: 30 })
      .notNull()
      .default("percentage"),


    value: decimal("value", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    minOrderAmount: decimal("min_order_amount", {
      precision: 19,
      scale: 4,
    }),


    maxDiscount: decimal("max_discount", {
      precision: 19,
      scale: 4,
    }),


    appliesTo: varchar("applies_to", { length: 30 })
      .default("all"),


    startDate: date("start_date")
      .notNull(),


    endDate: date("end_date")
      .notNull(),


    usageLimit: decimal("usage_limit", {
      precision: 10,
      scale: 0,
    }),


    usageCount: decimal("usage_count", {
      precision: 10,
      scale: 0,
    })
      .notNull()
      .default("0"),


    isActive: boolean("is_active")
      .notNull()
      .default(true),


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
      "promotions_company_idx",
    ).on(table.companyId),

    codeUnique: uniqueIndex(
      "promotions_company_code_idx",
    ).on(
      table.companyId,
      table.code,
    ),

    statusIdx: index(
      "promotions_active_idx",
    ).on(table.isActive),

  }),
);
