import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  decimal,
  date,
  index,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";

import {
  bankAccounts,
} from "./bankAccounts.js";


export const paymentSchedules = pgTable(
  "payment_schedules",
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


    payeeType: varchar("payee_type", { length: 20 })
      .notNull(),


    payeeId: uuid("payee_id"),


    payeeName: varchar("payee_name", { length: 255 })
      .notNull(),


    bankAccountId: uuid("bank_account_id")
      .references(
        () => bankAccounts.id,
        { onDelete: "set null" },
      ),


    amount: decimal("amount", {
      precision: 19,
      scale: 4,
    })
      .notNull(),


    reference: varchar("reference", { length: 255 }),


    frequency: varchar("frequency", { length: 20 })
      .notNull(),


    nextDate: date("next_date")
      .notNull(),


    endDate: date("end_date"),


    status: varchar("status", { length: 20 })
      .notNull()
      .default("active"),


    totalPaid: decimal("total_paid", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    lastPaidDate: timestamp("last_paid_date", {
      withTimezone: true,
    }),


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
      "payment_schedules_company_idx",
    ).on(table.companyId),

  }),
);
