import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  decimal,
  index,
} from "drizzle-orm/pg-core";

import {
  journalEntries,
} from "./journalEntries.js";

import {
  accounts,
} from "./accounts.js";


export const journalLines = pgTable(
  "journal_lines",
  {

    id: uuid("id")
      .defaultRandom()
      .primaryKey(),


    journalEntryId: uuid("journal_entry_id")
      .notNull()
      .references(
        () => journalEntries.id,
        { onDelete: "cascade" },
      ),


    accountId: uuid("account_id")
      .notNull()
      .references(
        () => accounts.id,
        { onDelete: "restrict" },
      ),


    debit: decimal("debit", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    credit: decimal("credit", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),


    description: text("description"),


    currency: varchar("currency", {
      length: 3,
    })
      .default("PGK"),


    exchangeRate: decimal("exchange_rate", {
      precision: 19,
      scale: 8,
    })
      .default("1"),


    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),


  },

  (table) => ({

    journalEntryIdx: index(
      "journal_lines_entry_idx",
    ).on(table.journalEntryId),

    accountIdx: index(
      "journal_lines_account_idx",
    ).on(table.accountId),

  }),
);
