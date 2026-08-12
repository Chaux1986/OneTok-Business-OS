import { pgTable, uuid, varchar, decimal, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";

export const swtBrackets = pgTable("swt_brackets", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  bracketOrder: integer("bracket_order").notNull(),
  fromAmount: decimal("from_amount", { precision: 19, scale: 4 }).notNull().default("0"),
  toAmount: decimal("to_amount", { precision: 19, scale: 4 }).notNull().default("999999"),
  rate: decimal("rate", { precision: 5, scale: 2 }).notNull().default("0"),
  bracketLabel: varchar("bracket_label", { length: 50 }).notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});
