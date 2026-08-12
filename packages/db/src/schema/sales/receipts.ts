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
  customers,
} from "./customers.js";

import {
  invoices,
} from "./invoices.js";

import {
  users,
} from "../core/users.js";


export const receipts = pgTable(
  "receipts",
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


    customerId: uuid("customer_id")
      .notNull()
      .references(
        () => customers.id,
        { onDelete: "restrict" },
      ),


    invoiceId: uuid("invoice_id")
      .references(
        () => invoices.id,
        { onDelete: "set null" },
      ),


    number: varchar("number", { length: 50 })
      .notNull(),


    date: date("date")
      .notNull(),


    amount: decimal("amount", {
      precision: 19,
      scale: 4,
    })
      .notNull(),


    paymentMethod: varchar("payment_method", {
      length: 30,
    })
      .notNull()
      .default("cash"),


    reference: varchar("reference", {
      length: 255,
    }),


    notes: text("notes"),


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
      "receipts_company_idx",
    ).on(table.companyId),

    customerIdx: index(
      "receipts_customer_idx",
    ).on(table.customerId),

    invoiceIdx: index(
      "receipts_invoice_idx",
    ).on(table.invoiceId),

    numberUnique: uniqueIndex(
      "receipts_company_number_idx",
    ).on(
      table.companyId,
      table.number,
    ),

  }),
);
