import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  date,
  boolean,
  jsonb,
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

import {
  users,
} from "../core/users.js";

import {
  accountingPeriods,
} from "./accountingPeriods.js";


export const journalEntries = pgTable(
  "journal_entries",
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


    periodId: uuid("period_id")
      .references(
        () => accountingPeriods.id,
        { onDelete: "set null" },
      ),


    number: varchar("number", { length: 50 })
      .notNull(),


    date: date("date")
      .notNull(),


    type: varchar("type", { length: 30 })
      .notNull(),


    status: varchar("status", {
      length: 20,
    })
      .notNull()
      .default("draft"),


    description: text("description"),


    reference: varchar("reference", {
      length: 255,
    }),


    reversingEntryId: uuid(
      "reversing_entry_id",
    )
      .references(
        (): PgColumn => journalEntries.id,
        { onDelete: "set null" },
      ),


    isRecurring: boolean("is_recurring")
      .notNull()
      .default(false),


    recurringRule: jsonb("recurring_rule"),


    metadata: jsonb("metadata"),


    postedAt: timestamp("posted_at", {
      withTimezone: true,
    }),


    postedBy: uuid("posted_by")
      .references(
        () => users.id,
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
      "journal_entries_company_idx",
    ).on(table.companyId),

    periodIdx: index(
      "journal_entries_period_idx",
    ).on(table.periodId),

    dateIdx: index(
      "journal_entries_date_idx",
    ).on(table.date),

    statusIdx: index(
      "journal_entries_status_idx",
    ).on(table.status),

    numberUnique: uniqueIndex(
      "journal_entries_company_number_idx",
    ).on(
      table.companyId,
      table.number,
    ),

    statusCheck: check(
      "journal_entries_status_check",
      sql`${table.status} IN ('draft', 'posted', 'voided')`,
    ),

  }),
);
