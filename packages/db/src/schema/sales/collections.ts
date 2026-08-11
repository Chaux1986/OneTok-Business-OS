import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  date,
  index,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";

import {
  customers,
} from "./customers.js";

import {
  invoices,
} from "./invoices.js";

import {
  users,
} from "../core/users.js";


export const collections = pgTable(
  "collections",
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


    invoiceId: uuid("invoice_id")
      .references(
        () => invoices.id,
        { onDelete: "set null" },
      ),


    assignedTo: uuid("assigned_to")
      .references(
        () => users.id,
        { onDelete: "set null" },
      ),


    contactMethod: varchar(
      "contact_method",
      { length: 50 },
    ),


    status: varchar("status", {
      length: 20,
    })
      .notNull()
      .default("open"),


    notes: text("notes"),


    followUpDate: date("follow_up_date"),


    completedAt: timestamp("completed_at", {
      withTimezone: true,
    }),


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
      "collections_company_idx",
    ).on(table.companyId),

    customerIdx: index(
      "collections_customer_idx",
    ).on(table.customerId),

    statusIdx: index(
      "collections_status_idx",
    ).on(table.status),

  }),
);
