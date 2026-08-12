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


export const vendorCredits = pgTable(
  "vendor_credits",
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


    reason: text("reason"),


    status: varchar("status", {
      length: 20,
    })
      .notNull()
      .default("draft"),


    subtotal: decimal("subtotal", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    taxAmount: decimal("tax_amount", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    total: decimal("total", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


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


    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),


  },

  (table) => ({

    companyIdx: index(
      "vendor_credits_company_idx",
    ).on(table.companyId),

    supplierIdx: index(
      "vendor_credits_supplier_idx",
    ).on(table.supplierId),

    numberUnique: uniqueIndex(
      "vendor_credits_company_number_idx",
    ).on(
      table.companyId,
      table.number,
    ),

  }),
);

export const vendorCreditLines = pgTable(
  "vendor_credit_lines",
  {

    id: uuid("id")
      .defaultRandom()
      .primaryKey(),


    vendorCreditId: uuid("vendor_credit_id")
      .notNull()
      .references(
        () => vendorCredits.id,
        { onDelete: "cascade" },
      ),


    description: text("description")
      .notNull(),


    quantity: decimal("quantity", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("1"),


    unitPrice: decimal("unit_price", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    taxRate: decimal("tax_rate", {
      precision: 5,
      scale: 2,
    })
      .notNull()
      .default("10"),


    total: decimal("total", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    sortOrder: decimal("sort_order", {
      precision: 10,
      scale: 0,
    })
      .default("0"),


  },

  (table) => ({

    noteIdx: index(
      "vendor_credit_lines_note_idx",
    ).on(table.vendorCreditId),

  }),
);
