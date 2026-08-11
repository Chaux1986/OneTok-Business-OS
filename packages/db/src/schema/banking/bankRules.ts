import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  boolean,
  integer,
  index,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";


export const bankRules = pgTable(
  "bank_rules",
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


    name: varchar("name", { length: 255 })
      .notNull(),


    conditionField: varchar("condition_field", {
      length: 50,
    })
      .notNull(),


    conditionOperator: varchar("condition_operator", {
      length: 20,
    })
      .notNull(),


    conditionValue: text("condition_value")
      .notNull(),


    actionType: varchar("action_type", { length: 50 })
      .notNull(),


    actionValue: text("action_value"),


    enabled: boolean("enabled")
      .notNull()
      .default(true),


    priority: integer("priority")
      .notNull()
      .default(0),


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
      "bank_rules_company_idx",
    ).on(table.companyId),

  }),
);
