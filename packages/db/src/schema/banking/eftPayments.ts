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

import {
  bankAccounts,
} from "./bankAccounts.js";


export const eftPayments = pgTable(
  "eft_payments",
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


    payeeName: varchar("payee_name", { length: 255 })
      .notNull(),


    payeeBankCode: varchar("payee_bank_code", {
      length: 20,
    }),


    payeeAccountNumber: varchar("payee_account_number", {
      length: 50,
    })
      .notNull(),


    payeeBsb: varchar("payee_bsb", { length: 20 }),


    amount: decimal("amount", {
      precision: 19,
      scale: 4,
    })
      .notNull(),


    reference: varchar("reference", { length: 255 }),


    paymentDate: timestamp("payment_date", {
      withTimezone: true,
    }),


    status: varchar("status", { length: 20 })
      .notNull()
      .default("pending"),


    fileGenerated: boolean("file_generated")
      .notNull()
      .default(false),


    fileName: varchar("file_name", { length: 255 }),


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
      "eft_payments_company_idx",
    ).on(table.companyId),

  }),
);
