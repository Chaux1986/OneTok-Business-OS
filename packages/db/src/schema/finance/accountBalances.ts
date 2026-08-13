import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  decimal,
  integer,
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
  accounts,
} from "./accounts.js";

import {
  accountingPeriods,
} from "./accountingPeriods.js";


export const accountBalances = pgTable(
  "account_balances",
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


    accountId: uuid("account_id")
      .notNull()
      .references(
        () => accounts.id,
        { onDelete: "cascade" },
      ),


    periodId: uuid("period_id")
      .notNull()
      .references(
        () => accountingPeriods.id,
        { onDelete: "cascade" },
      ),


    openingDebit: decimal("opening_debit", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    openingCredit: decimal(
      "opening_credit",
      { precision: 19, scale: 4 },
    )
      .notNull()
      .default("0"),


    periodDebit: decimal("period_debit", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    periodCredit: decimal(
      "period_credit",
      { precision: 19, scale: 4 },
    )
      .notNull()
      .default("0"),


    closingDebit: decimal(
      "closing_debit",
      { precision: 19, scale: 4 },
    )
      .notNull()
      .default("0"),


    closingCredit: decimal(
      "closing_credit",
      { precision: 19, scale: 4 },
    )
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
      "account_balances_company_idx",
    ).on(table.companyId),

    accountIdx: index(
      "account_balances_account_idx",
    ).on(table.accountId),

    periodIdx: index(
      "account_balances_period_idx",
    ).on(table.periodId),

    uniqueKey: uniqueIndex(
      "account_balances_account_period_idx",
    ).on(
      table.accountId,
      table.periodId,
    ),

    balancesNonNegative: check(
      "account_balances_non_negative",
      sql`${table.openingDebit}::numeric >= 0
        AND ${table.openingCredit}::numeric >= 0
        AND ${table.periodDebit}::numeric >= 0
        AND ${table.periodCredit}::numeric >= 0
        AND ${table.closingDebit}::numeric >= 0
        AND ${table.closingCredit}::numeric >= 0`,
    ),

  }),
);
