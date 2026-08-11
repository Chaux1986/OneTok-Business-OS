import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  decimal,
  integer,
  index,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";

import {
  bankAccounts,
} from "./bankAccounts.js";


export const bankStatements = pgTable(
  "bank_statements",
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


    statementDate: timestamp("statement_date", {
      withTimezone: true,
    })
      .notNull(),


    endingBalance: decimal("ending_balance", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    totalDeposits: decimal("total_deposits", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    totalWithdrawals: decimal("total_withdrawals", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    fileName: varchar("file_name", { length: 255 }),


    status: varchar("status", { length: 20 })
      .notNull()
      .default("pending"),


    uploadedBy: uuid("uploaded_by"),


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
      "bank_statements_company_idx",
    ).on(table.companyId),

    accountIdx: index(
      "bank_statements_account_idx",
    ).on(table.bankAccountId),

  }),
);


export const bankStatementLines = pgTable(
  "bank_statement_lines",
  {

    id: uuid("id")
      .defaultRandom()
      .primaryKey(),


    statementId: uuid("statement_id")
      .notNull()
      .references(
        () => bankStatements.id,
        { onDelete: "cascade" },
      ),


    date: timestamp("date", {
      withTimezone: true,
    })
      .notNull(),


    description: text("description"),


    reference: varchar("reference", { length: 100 }),


    debitAmount: decimal("debit_amount", {
      precision: 19,
      scale: 4,
    })
      .default("0"),


    creditAmount: decimal("credit_amount", {
      precision: 19,
      scale: 4,
    })
      .default("0"),


    isMatched: varchar("is_matched", { length: 20 })
      .notNull()
      .default("unmatched"),


    matchedTransactionId: uuid("matched_transaction_id"),


    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),

  },

  (table) => ({

    statementIdx: index(
      "bank_statement_lines_statement_idx",
    ).on(table.statementId),

  }),
);
