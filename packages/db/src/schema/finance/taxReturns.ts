import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  date,
  decimal,
  integer,
  index,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";


export const taxReturns = pgTable(
  "tax_returns",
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

    period: varchar("period", { length: 10 })
      .notNull(),

    taxType: varchar("tax_type", {
      length: 20,
    })
      .notNull()
      .default("GST"),

    startDate: date("start_date")
      .notNull(),

    endDate: date("end_date")
      .notNull(),

    totalSales: decimal("total_sales", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),

    totalPurchases: decimal("total_purchases", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),

    taxOnSales: decimal("tax_on_sales", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),

    taxOnPurchases: decimal("tax_on_purchases", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),

    netTaxPayable: decimal("net_tax_payable", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),

    status: varchar("status", {
      length: 20,
    })
      .notNull()
      .default("draft"),

    filedDate: date("filed_date"),

    notes: text("notes"),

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
      "tax_returns_company_idx",
    ).on(table.companyId),

    periodIdx: index(
      "tax_returns_period_idx",
    ).on(table.period),

  }),
);
