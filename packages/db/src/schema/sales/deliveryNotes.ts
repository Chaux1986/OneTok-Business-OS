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
  users,
} from "../core/users.js";


export const deliveryNotes = pgTable(
  "delivery_notes",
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


    number: varchar("number", { length: 50 })
      .notNull(),


    date: date("date")
      .notNull(),


    reference: varchar("reference", {
      length: 255,
    }),


    status: varchar("status", {
      length: 20,
    })
      .notNull()
      .default("draft"),


    notes: text("notes"),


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
      "delivery_notes_company_idx",
    ).on(table.companyId),

    customerIdx: index(
      "delivery_notes_customer_idx",
    ).on(table.customerId),

    numberUnique: uniqueIndex(
      "delivery_notes_company_number_idx",
    ).on(
      table.companyId,
      table.number,
    ),

  }),
);

export const deliveryNoteLines = pgTable(
  "delivery_note_lines",
  {

    id: uuid("id")
      .defaultRandom()
      .primaryKey(),


    deliveryNoteId: uuid("delivery_note_id")
      .notNull()
      .references(
        () => deliveryNotes.id,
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


    unit: varchar("unit", { length: 50 }),


    notes: text("notes"),


    sortOrder: decimal("sort_order", {
      precision: 10,
      scale: 0,
    })
      .default("0"),


  },

  (table) => ({

    noteIdx: index(
      "delivery_note_lines_note_idx",
    ).on(table.deliveryNoteId),

  }),
);
