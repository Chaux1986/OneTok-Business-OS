import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  date,
  decimal,
  index,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";

import {
  users,
} from "../core/users.js";


export const salesPerformance = pgTable(
  "sales_performance",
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


    userId: uuid("user_id")
      .notNull()
      .references(
        () => users.id,
        { onDelete: "cascade" },
      ),


    periodStart: date("period_start")
      .notNull(),


    periodEnd: date("period_end")
      .notNull(),


    totalRevenue: decimal("total_revenue", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    totalOrders: decimal("total_orders", {
      precision: 10,
      scale: 0,
    })
      .notNull()
      .default("0"),


    totalQuotes: decimal("total_quotes", {
      precision: 10,
      scale: 0,
    })
      .notNull()
      .default("0"),


    convertedQuotes: decimal("converted_quotes", {
      precision: 10,
      scale: 0,
    })
      .notNull()
      .default("0"),


    newCustomers: decimal("new_customers", {
      precision: 10,
      scale: 0,
    })
      .notNull()
      .default("0"),


    avgOrderValue: decimal("avg_order_value", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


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
      "sales_performance_company_idx",
    ).on(table.companyId),

    userIdx: index(
      "sales_performance_user_idx",
    ).on(table.userId),

    periodIdx: index(
      "sales_performance_period_idx",
    ).on(table.periodStart),

  }),
);
