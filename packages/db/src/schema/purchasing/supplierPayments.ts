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
  suppliers,
} from "./suppliers.js";

import {
  bills,
} from "./bills.js";

import {
  users,
} from "../core/users.js";


export const supplierPayments = pgTable(
  "supplier_payments",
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


    supplierId: uuid("supplier_id")
      .notNull()
      .references(
        () => suppliers.id,
        { onDelete: "restrict" },
      ),


    billId: uuid("bill_id")
      .references(
        () => bills.id,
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
      .default("bank_transfer"),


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
      "supplier_payments_company_idx",
    ).on(table.companyId),

    supplierIdx: index(
      "supplier_payments_supplier_idx",
    ).on(table.supplierId),

    billIdx: index(
      "supplier_payments_bill_idx",
    ).on(table.billId),

    numberUnique: uniqueIndex(
      "supplier_payments_company_number_idx",
    ).on(
      table.companyId,
      table.number,
    ),

  }),
);
