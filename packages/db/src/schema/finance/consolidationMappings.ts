import {
  pgTable,
  uuid,
  varchar,
  decimal,
  timestamp,
  boolean,
  index,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";

import {
  accounts,
} from "./accounts.js";

export const consolidationMappings = pgTable(
  "consolidation_mappings",
  {
    id: uuid("id")
      .defaultRandom()
      .primaryKey(),

    parentCompanyId: uuid("parent_company_id")
      .notNull()
      .references(
        () => companies.id,
        { onDelete: "cascade" },
      ),

    subsidiaryCompanyId: uuid("subsidiary_company_id")
      .notNull()
      .references(
        () => companies.id,
        { onDelete: "cascade" },
      ),

    parentAccountId: uuid("parent_account_id")
      .notNull()
      .references(
        () => accounts.id,
        { onDelete: "restrict" },
      ),

    subsidiaryAccountId: uuid("subsidiary_account_id")
      .notNull()
      .references(
        () => accounts.id,
        { onDelete: "restrict" },
      ),

    ownershipPercentage: decimal("ownership_percentage", {
      precision: 5,
      scale: 2,
    })
      .notNull()
      .default("100"),

    isIntercompany: boolean("is_intercompany")
      .notNull()
      .default(false),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },

  (table) => ({
    parentIdx: index(
      "consolidation_parent_idx",
    ).on(table.parentCompanyId),

    subsidiaryIdx: index(
      "consolidation_subsidiary_idx",
    ).on(table.subsidiaryCompanyId),
  }),
);
