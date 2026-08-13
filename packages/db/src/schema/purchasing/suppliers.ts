import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  boolean,
  decimal,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";


export const suppliers = pgTable(
  "suppliers",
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


    code: varchar("code", { length: 20 })
      .notNull(),


    name: varchar("name", { length: 255 })
      .notNull(),


    email: varchar("email", {
      length: 255,
    }),

    phone: varchar("phone", {
      length: 50,
    }),

    address: text("address"),

    taxNumber: varchar("tax_number", {
      length: 100,
    }),

    bankAccount: varchar("bank_account", {
      length: 100,
    }),

    isActive: boolean("is_active")
      .notNull()
      .default(true),


    notes: text("notes"),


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
      "suppliers_company_idx",
    ).on(table.companyId),

    codeUnique: uniqueIndex(
      "suppliers_company_code_unique",
    ).on(
      table.companyId,
      table.code,
    ),

  }),
);
