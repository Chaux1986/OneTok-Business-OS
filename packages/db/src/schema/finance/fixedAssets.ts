import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  date,
  decimal,
  index,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";


export const fixedAssets = pgTable(
  "fixed_assets",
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

    code: varchar("code", { length: 20 })
      .notNull(),

    name: varchar("name", { length: 255 })
      .notNull(),

    description: text("description"),

    category: varchar("category", {
      length: 50,
    }),

    purchaseDate: date("purchase_date")
      .notNull(),

    purchaseCost: decimal("purchase_cost", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),

    residualValue: decimal("residual_value", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),

    usefulLifeMonths: decimal("useful_life_months", {
      precision: 5,
      scale: 0,
    })
      .notNull()
      .default("60"),

    depreciationMethod: varchar("depreciation_method", {
      length: 20,
    })
      .notNull()
      .default("straight_line"),

    currentValue: decimal("current_value", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),

    accumulatedDepreciation: decimal("accumulated_depreciation", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),

    status: varchar("status", {
      length: 20,
    })
      .notNull()
      .default("active"),

    location: varchar("location", {
      length: 255,
    }),

    serialNumber: varchar("serial_number", {
      length: 100,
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
      "fixed_assets_company_idx",
    ).on(table.companyId),

    statusIdx: index(
      "fixed_assets_status_idx",
    ).on(table.status),

  }),
);
