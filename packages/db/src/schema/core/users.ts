import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  boolean,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "./companies.js";

import {
  branches,
} from "./branches.js";


export const users = pgTable("users", {

  id: uuid("id")
    .defaultRandom()
    .primaryKey(),


  companyId: uuid("company_id")
    .notNull()
    .references(
      () => companies.id,
      {
        onDelete: "cascade",
      }
    ),


  branchId: uuid("branch_id")
    .references(
      () => branches.id,
      {
        onDelete: "set null",
      }
    ),


  email: varchar("email", {
    length: 255,
  })
    .notNull(),


  passwordHash: varchar("password_hash", {
    length: 255,
  })
    .notNull(),


  firstName: varchar("first_name", {
    length: 100,
  }),


  lastName: varchar("last_name", {
    length: 100,
  }),


  twoFactorSecret: text("two_factor_secret"),

  twoFactorEnabled: boolean("two_factor_enabled")
    .notNull()
    .default(false),

  isActive: boolean("is_active")
    .notNull()
    .default(true),


  createdAt: timestamp(
    "created_at",
    {
      withTimezone: true,
    }
  )
    .notNull()
    .defaultNow(),


  updatedAt: timestamp(
    "updated_at",
    {
      withTimezone: true,
    }
  )
    .notNull()
    .defaultNow(),

}, (table) => ({

  companyIdx: index(
    "users_company_idx"
  )
    .on(
      table.companyId
    ),

  branchIdx: index(
    "users_branch_idx"
  )
    .on(
      table.branchId
    ),

  companyEmailIdx: uniqueIndex(
    "users_company_email_key"
  )
    .on(
      table.companyId,
      table.email
    ),

}));
