import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  boolean,
  text,
} from "drizzle-orm/pg-core";


export const companies = pgTable("companies", {

  id: uuid("id")
    .defaultRandom()
    .primaryKey(),


  name: varchar("name", {
    length: 255,
  })
    .notNull(),


  legalName: varchar("legal_name", {
    length: 255,
  }),


  registrationNumber: varchar(
    "registration_number",
    {
      length: 100,
    }
  ),


  taxNumber: varchar(
    "tax_number",
    {
      length: 100,
    }
  ),


  email: varchar("email", {
    length: 255,
  }),


  phone: varchar("phone", {
    length: 50,
  }),


  address: text("address"),


  country: varchar("country", {
    length: 100,
  })
    .default("Papua New Guinea"),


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

});
