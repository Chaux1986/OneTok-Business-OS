import {
  pgTable,
  uuid,
  varchar,
  decimal,
  timestamp,
  index,
} from "drizzle-orm/pg-core";

import { budgets } from "./budgets.js";
import { accounts } from "./accounts.js";

export const budgetLines = pgTable("budget_lines", {
  id: uuid("id")
    .defaultRandom()
    .primaryKey(),

  budgetId: uuid("budget_id")
    .notNull()
    .references(() => budgets.id, { onDelete: "cascade" }),

  accountId: uuid("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "restrict" }),

  month: varchar("month", { length: 2 })
    .notNull(),

  amount: decimal("amount", { precision: 19, scale: 4 })
    .notNull()
    .default("0"),

  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
}, (table) => ({
  budgetIdx: index("budget_lines_budget_idx").on(table.budgetId),
  accountIdx: index("budget_lines_account_idx").on(table.accountId),
}));
