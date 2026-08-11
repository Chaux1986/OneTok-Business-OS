import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  boolean,
  decimal,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";


export const bankAccounts = pgTable(
  "bank_accounts",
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


    code: varchar("code", { length: 20 })
      .notNull(),


    name: varchar("name", { length: 255 })
      .notNull(),


    bankName: varchar("bank_name", {
      length: 255,
    })
      .notNull(),


    accountNumber: varchar("account_number", {
      length: 100,
    }),


    bsb: varchar("bsb", { length: 20 }),


    swift: varchar("swift", { length: 20 }),


    currency: varchar("currency", {
      length: 3,
    })
      .default("PGK"),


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


    isActive: boolean("is_active")
      .notNull()
      .default(true),


    isDefault: boolean("is_default")
      .notNull()
      .default(false),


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
      "bank_accounts_company_idx",
    ).on(table.companyId),

    codeUnique: uniqueIndex(
      "bank_accounts_company_code_idx",
    ).on(
      table.companyId,
      table.code,
    ),

  }),
);
