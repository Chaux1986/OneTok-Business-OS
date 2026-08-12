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


export const creditNotes = pgTable(
  "credit_notes",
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
      "credit_notes_company_idx",
    ).on(table.companyId),

    customerIdx: index(
      "credit_notes_customer_idx",
    ).on(table.customerId),

    numberUnique: uniqueIndex(
      "credit_notes_company_number_idx",
    ).on(
      table.companyId,
      table.number,
    ),

  }),
);

export const creditNoteLines = pgTable(
  "credit_note_lines",
  {

    id: uuid("id")
      .defaultRandom()
      .primaryKey(),


    creditNoteId: uuid("credit_note_id")
      .notNull()
      .references(
        () => creditNotes.id,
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
      "credit_note_lines_note_idx",
    ).on(table.creditNoteId),

  }),
);
