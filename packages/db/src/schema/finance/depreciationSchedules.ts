import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  date,
  decimal,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";

import {
  fixedAssets,
} from "./fixedAssets.js";


export const depreciationSchedules = pgTable(
  "depreciation_schedules",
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

    assetId: uuid("asset_id")
      .notNull()
      .references(
        () => fixedAssets.id,
        { onDelete: "cascade" },
      ),

    periodDate: date("period_date")
      .notNull(),

    amount: decimal("amount", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),

    runningAccumulated: decimal("running_accumulated", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),

    journalEntryId: uuid("journal_entry_id"),

    status: varchar("status", { length: 20 })
      .notNull()
      .default("posted"),

    notes: text("notes"),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    companyIdx: index("ds_company_idx").on(table.companyId),
    assetIdx: index("ds_asset_idx").on(table.assetId),
    periodIdx: index("ds_period_idx").on(table.periodDate),
    assetPeriodUnique: uniqueIndex("ds_asset_period_unique").on(
      table.assetId,
      table.periodDate,
    ),
  }),
);
