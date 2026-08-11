import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  decimal,
  boolean,
  index,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";


export const pettyCashFunds = pgTable(
  "petty_cash_funds",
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


    custodian: varchar("custodian", { length: 255 })
      .notNull(),


    openingBalance: decimal("opening_balance", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    currentBalance: decimal("current_balance", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    currency: varchar("currency", { length: 3 })
      .default("PGK"),


    isActive: boolean("is_active")
      .notNull()
      .default(true),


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
      "petty_cash_funds_company_idx",
    ).on(table.companyId),

  }),
);


export const pettyCashTransactions = pgTable(
  "petty_cash_transactions",
  {

    id: uuid("id")
      .defaultRandom()
      .primaryKey(),


    fundId: uuid("fund_id")
      .notNull()
      .references(
        () => pettyCashFunds.id,
        { onDelete: "cascade" },
      ),


    companyId: uuid("company_id")
      .notNull()
      .references(
        () => companies.id,
        { onDelete: "cascade" },
      ),


    date: timestamp("date", {
      withTimezone: true,
    })
      .notNull(),


    type: varchar("type", { length: 20 })
      .notNull(),


    description: text("description"),


    category: varchar("category", { length: 50 }),


    amount: decimal("amount", {
      precision: 19,
      scale: 4,
    })
      .notNull(),


    receiptReference: varchar("receipt_reference", {
      length: 100,
    }),


    approvedBy: uuid("approved_by"),


    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),

  },

  (table) => ({

    fundIdx: index(
      "petty_cash_tx_fund_idx",
    ).on(table.fundId),

    companyIdx: index(
      "petty_cash_tx_company_idx",
    ).on(table.companyId),

  }),
);
