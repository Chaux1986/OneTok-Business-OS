import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "./companies.js";


export const roles = pgTable("roles", {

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
    length: 100,
  })
    .notNull(),


  description: varchar("description", {
    length: 255,
  }),


  createdAt: timestamp(
    "created_at",
    {
      withTimezone:true,
    }
  )
    .notNull()
    .defaultNow(),

}, (table) => ({

  companyNameIdx: uniqueIndex(
    "roles_company_name_idx"
  )
    .on(
      table.companyId,
      table.name
    ),

}));
