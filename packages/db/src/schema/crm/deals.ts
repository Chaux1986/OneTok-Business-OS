import { pgTable, uuid, varchar, text, timestamp, date, integer, decimal, index } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";
import { crmAccounts } from "./accounts.js";

export const deals = pgTable(
  "deals",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    accountId: uuid("account_id").references(() => crmAccounts.id, { onDelete: "set null" }),
    name: varchar("name", { length: 255 }).notNull(),
    stage: varchar("stage", { length: 50 }).notNull().default("prospecting"),
    amount: decimal("amount", { precision: 19, scale: 4 }).notNull().default("0"),
    currency: varchar("currency", { length: 3 }).default("PGK"),
    probability: integer("probability").notNull().default(0),
    expectedCloseDate: date("expected_close_date"),
    assignedTo: varchar("assigned_to", { length: 255 }),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("deals_company_idx").on(table.companyId),
    accountIdx: index("deals_account_idx").on(table.accountId),
    stageIdx: index("deals_stage_idx").on(table.stage),
  }),
);
