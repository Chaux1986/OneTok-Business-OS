import { pgTable, uuid, varchar, text, timestamp, decimal, boolean, index } from "drizzle-orm/pg-core";

export const subscriptionPlans = pgTable(
  "subscription_plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    code: varchar("code", { length: 50 }).notNull(),
    description: text("description"),
    price: decimal("price", { precision: 19, scale: 4 }).notNull().default("0"),
    currency: varchar("currency", { length: 3 }).default("PGK"),
    billingCycle: varchar("billing_cycle", { length: 20 }).notNull().default("monthly"),
    features: text("features"),
    isActive: boolean("is_active").default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    isActiveIdx: index("subscription_plans_is_active_idx").on(table.isActive),
  }),
);
