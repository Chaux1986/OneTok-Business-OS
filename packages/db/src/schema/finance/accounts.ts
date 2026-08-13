import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  timestamp,
  integer,
  index,
  uniqueIndex,
  check,
  type PgColumn,
} from "drizzle-orm/pg-core";

import {
  sql,
} from "drizzle-orm";

import {
  companies,
} from "../core/companies.js";


export const accounts = pgTable(
  "accounts",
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


    parentId: uuid("parent_id")
      .references(
        (): PgColumn => accounts.id,
        { onDelete: "set null" },
      ),


    code: varchar("code", { length: 20 })
      .notNull(),


    name: varchar("name", { length: 255 })
      .notNull(),


    type: varchar("type", { length: 30 })
      .notNull(),


    subType: varchar("sub_type", {
      length: 30,
    }),


    description: text("description"),


    isActive: boolean("is_active")
      .notNull()
      .default(true),


    isSystem: boolean("is_system")
      .notNull()
      .default(false),


    currency: varchar("currency", {
      length: 3,
    })
      .default("PGK"),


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
      "accounts_company_idx",
    ).on(table.companyId),

    parentIdx: index(
      "accounts_parent_idx",
    ).on(table.parentId),

    typeIdx: index(
      "accounts_type_idx",
    ).on(table.type),

    codeUnique: uniqueIndex(
      "accounts_company_code_idx",
    ).on(
      table.companyId,
      table.code,
    ),

    typeCheck: check(
      "accounts_type_check",
      sql`${table.type} IN (
        'asset', 'liability', 'equity', 'income',
        'expense', 'cogs', 'other_income', 'other_expense'
      )`,
    ),

  }),
);
