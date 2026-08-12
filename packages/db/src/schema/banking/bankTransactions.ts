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
  bankAccounts,
} from "./bankAccounts.js";

import {
  users,
} from "../core/users.js";


export const bankTransactions = pgTable(
  "bank_transactions",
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


    bankAccountId: uuid("bank_account_id")
      .notNull()
      .references(
        () => bankAccounts.id,
        { onDelete: "cascade" },
      ),


    number: varchar("number", { length: 50 })
      .notNull(),


    date: date("date")
      .notNull(),


    type: varchar("type", { length: 30 })
      .notNull(),


    description: text("description"),


    payee: varchar("payee", {
      length: 255,
    }),


    reference: varchar("reference", {
      length: 255,
    }),


    amount: decimal("amount", {
      precision: 19,
      scale: 4,
    })
      .notNull(),


    balance: decimal("balance", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    reconciled: boolean("reconciled")
      .notNull()
      .default(false),


    reconciledAt: timestamp("reconciled_at", {
      withTimezone: true,
    }),


    journalEntryId: uuid(
      "journal_entry_id",
    ),


    voidedAt: timestamp("voided_at", {
      withTimezone: true,
    }),


    voidedBy: uuid("voided_by")
      .references(
        () => users.id,
        { onDelete: "set null" },
      ),


    voidReason: text("void_reason"),


    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),


  },

  (table) => ({

    companyIdx: index(
      "bank_transactions_company_idx",
    ).on(table.companyId),

    bankAccountIdx: index(
      "bank_transactions_bank_account_idx",
    ).on(table.bankAccountId),

    dateIdx: index(
      "bank_transactions_date_idx",
    ).on(table.date),

    numberUnique: uniqueIndex(
      "bank_transactions_company_number_idx",
    ).on(
      table.companyId,
      table.number,
    ),

  }),
);
