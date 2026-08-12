import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  date,
  decimal,
  integer,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";

import {
  journalEntries,
} from "../finance/journalEntries.js";

import {
  users,
} from "../core/users.js";


export const payRuns = pgTable(
  "pay_runs",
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


    number: varchar("number", { length: 50 })
      .notNull(),


    name: varchar("name", { length: 100 })
      .notNull(),


    startDate: date("start_date")
      .notNull(),


    endDate: date("end_date")
      .notNull(),


    payDate: date("pay_date")
      .notNull(),


    status: varchar("status", {
      length: 20,
    })
      .notNull()
      .default("draft"),


    totalGross: decimal("total_gross", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    totalTax: decimal("total_tax", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    totalDeductions: decimal(
      "total_deductions",
      { precision: 19, scale: 4 },
    )
      .notNull()
      .default("0"),


    totalNet: decimal("total_net", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    employeeCount: integer(
      "employee_count",
    )
      .notNull()
      .default(0),


    journalEntryId: uuid("journal_entry_id")
      .references(
        () => journalEntries.id,
        { onDelete: "set null" },
      ),


    voidedAt: timestamp("voided_at", {
      withTimezone: true,
    }),


    voidedBy: uuid("voided_by")
      .references(
        () => users.id,
        { onDelete: "set null" },
      ),


    voidReason: text("void_reason"),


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
      "pay_runs_company_idx",
    ).on(table.companyId),

    numberUnique: uniqueIndex(
      "pay_runs_company_number_idx",
    ).on(
      table.companyId,
      table.number,
    ),

  }),
);
