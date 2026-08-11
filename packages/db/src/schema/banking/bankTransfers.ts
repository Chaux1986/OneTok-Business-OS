import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  decimal,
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


export const bankTransfers = pgTable(
  "bank_transfers",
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


    fromBankAccountId: uuid("from_bank_account_id")
      .notNull()
      .references(
        () => bankAccounts.id,
        { onDelete: "restrict" },
      ),


    toBankAccountId: uuid("to_bank_account_id")
      .notNull()
      .references(
        () => bankAccounts.id,
        { onDelete: "restrict" },
      ),


    number: varchar("number", { length: 50 })
      .notNull(),


    date: timestamp("date", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),


    amount: decimal("amount", {
      precision: 19,
      scale: 4,
    })
      .notNull(),


    description: text("description"),


    reference: varchar("reference", {
      length: 255,
    }),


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


  },

  (table) => ({

    companyIdx: index(
      "bank_transfers_company_idx",
    ).on(table.companyId),

    fromAccountIdx: index(
      "bank_transfers_from_account_idx",
    ).on(table.fromBankAccountId),

    toAccountIdx: index(
      "bank_transfers_to_account_idx",
    ).on(table.toBankAccountId),

    numberUnique: uniqueIndex(
      "bank_transfers_company_number_idx",
    ).on(
      table.companyId,
      table.number,
    ),

  }),
);
