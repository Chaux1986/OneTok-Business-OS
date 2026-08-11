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
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";

import {
  users,
} from "../core/users.js";


export const salesTargets = pgTable(
  "sales_targets",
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


    assignedTo: uuid("assigned_to")
      .references(
        () => users.id,
        { onDelete: "set null" },
      ),


    name: varchar("name", { length: 255 })
      .notNull(),


    periodType: varchar("period_type", { length: 20 })
      .notNull()
      .default("monthly"),


    periodStart: date("period_start")
      .notNull(),


    periodEnd: date("period_end")
      .notNull(),


    targetRevenue: decimal("target_revenue", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    targetOrders: decimal("target_orders", {
      precision: 10,
      scale: 0,
    })
      .notNull()
      .default("0"),


    targetNewCustomers: decimal("target_new_customers", {
      precision: 10,
      scale: 0,
    })
      .notNull()
      .default("0"),


    actualRevenue: decimal("actual_revenue", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    actualOrders: decimal("actual_orders", {
      precision: 10,
      scale: 0,
    })
      .notNull()
      .default("0"),


    actualNewCustomers: decimal("actual_new_customers", {
      precision: 10,
      scale: 0,
    })
      .notNull()
      .default("0"),


    status: varchar("status", { length: 20 })
      .notNull()
      .default("active"),


    notes: text("notes"),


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
      "sales_targets_company_idx",
    ).on(table.companyId),

    assignedToIdx: index(
      "sales_targets_assigned_idx",
    ).on(table.assignedTo),

    statusIdx: index(
      "sales_targets_status_idx",
    ).on(table.status),

    periodUnique: uniqueIndex(
      "sales_targets_period_assignee_idx",
    ).on(
      table.companyId,
      table.assignedTo,
      table.periodStart,
    ),

  }),
);
