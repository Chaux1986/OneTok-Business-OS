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


export const customers = pgTable(
  "customers",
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

    creditLimit: decimal("credit_limit", {
      precision: 19,
      scale: 4,
    })
      .default("0"),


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
      "customers_company_idx",
    ).on(table.companyId),

    codeUnique: uniqueIndex(
      "customers_company_code_unique",
    ).on(
      table.companyId,
      table.code,
    ),

  }),
);
