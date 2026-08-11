import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  date,
  boolean,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";


export const accountingPeriods = pgTable(
  "accounting_periods",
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


    name: varchar("name", { length: 100 })
      .notNull(),


    startDate: date("start_date")
      .notNull(),


    endDate: date("end_date")
      .notNull(),


    status: varchar("status", {
      length: 20,
    })
      .notNull()
      .default("open"),


    isFiscalYear: boolean("is_fiscal_year")
      .notNull()
      .default(false),


    closedAt: timestamp("closed_at", {
      withTimezone: true,
    }),


    closedBy: uuid("closed_by"),


    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),


  },

  (table) => ({

    companyIdx: index(
      "accounting_periods_company_idx",
    ).on(table.companyId),

    statusIdx: index(
      "accounting_periods_status_idx",
    ).on(table.status),

    dateUnique: uniqueIndex(
      "accounting_periods_company_dates_idx",
    ).on(
      table.companyId,
      table.startDate,
      table.endDate,
    ),

  }),
);
