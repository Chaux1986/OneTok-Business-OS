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
  check,
} from "drizzle-orm/pg-core";

import {
  sql,
} from "drizzle-orm";

import {
  companies,
} from "../core/companies.js";

import {
  suppliers,
} from "./suppliers.js";

import {
  users,
} from "../core/users.js";

import {
  journalEntries,
} from "../finance/journalEntries.js";


export const bills = pgTable(
  "bills",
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


    number: varchar("number", { length: 50 })
      .notNull(),


    supplierReference: varchar(
      "supplier_reference",
      { length: 255 },
    ),


    date: date("date")
      .notNull(),


    dueDate: date("due_date")
      .notNull(),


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


    amountPaid: decimal("amount_paid", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    currency: varchar("currency", {
      length: 3,
    })
      .default("PGK"),


    description: text("description"),


    journalEntryId: uuid(
      "journal_entry_id",
    )
      .references(
        () => journalEntries.id,
        { onDelete: "set null" },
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
      "bills_company_idx",
    ).on(table.companyId),

    supplierIdx: index(
      "bills_supplier_idx",
    ).on(table.supplierId),

    statusIdx: index(
      "bills_status_idx",
    ).on(table.status),

    dateIdx: index(
      "bills_date_idx",
    ).on(table.date),

    numberUnique: uniqueIndex(
      "bills_company_number_idx",
    ).on(
      table.companyId,
      table.number,
    ),

    statusCheck: check(
      "bills_status_check",
      sql`${table.status} IN ('draft', 'posted', 'paid', 'voided')`,
    ),

  }),
);
