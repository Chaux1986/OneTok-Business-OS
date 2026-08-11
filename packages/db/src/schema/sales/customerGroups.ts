import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  index,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";


export const customerGroups = pgTable(
  "customer_groups",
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


    description: text("description"),


    color: varchar("color", { length: 20 })
      .default("blue"),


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
      "customer_groups_company_idx",
    ).on(table.companyId),

  }),
);
