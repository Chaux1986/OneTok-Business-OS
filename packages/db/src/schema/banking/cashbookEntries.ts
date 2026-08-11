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


export const cashbookEntries = pgTable(
  "cashbook_entries",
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


    date: timestamp("date", {
      withTimezone: true,
    })
      .notNull(),


    type: varchar("type", { length: 20 })
      .notNull(),


    description: text("description"),


    category: varchar("category", { length: 50 }),


    payee: varchar("payee", { length: 255 }),


    amount: decimal("amount", {
      precision: 19,
      scale: 4,
    })
      .notNull(),


    paymentMethod: varchar("payment_method", {
      length: 50,
    }),


    reference: varchar("reference", { length: 100 }),


    reconciled: boolean("reconciled")
      .notNull()
      .default(false),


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
      "cashbook_entries_company_idx",
    ).on(table.companyId),

  }),
);
