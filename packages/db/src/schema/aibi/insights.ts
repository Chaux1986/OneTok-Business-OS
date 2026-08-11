import { pgTable, uuid, varchar, text, boolean, timestamp, index } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";

export const insights = pgTable(
  "insights",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    insightType: varchar("insight_type", { length: 50 }),
    data: text("data"),
    generatedAt: timestamp("generated_at", { withTimezone: true }).defaultNow(),
    isActive: boolean("is_active").default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("insights_company_idx").on(table.companyId),
    typeIdx: index("insights_type_idx").on(table.insightType),
  }),
);
