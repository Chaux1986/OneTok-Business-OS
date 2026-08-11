import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  boolean,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "./companies.js";


export const branches = pgTable("branches", {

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


  name: varchar("name", {
    length: 255,
  })
    .notNull(),


  code: varchar("code", {
    length: 50,
  })
    .notNull(),


  address: text("address"),


  phone: varchar("phone", {
    length: 50,
  }),


  email: varchar("email", {
    length: 255,
  }),


  isHeadOffice: boolean("is_head_office")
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

  companyCodeIdx: uniqueIndex(
    "branches_company_code_idx"
  )
    .on(
      table.companyId,
      table.code
    ),

}));
