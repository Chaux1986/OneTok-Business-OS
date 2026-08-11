import { pgTable, uuid, varchar, text, timestamp, index } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";

export const interactions = pgTable(
  "interactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    accountId: uuid("account_id"),
    contactId: uuid("contact_id"),
    type: varchar("type", { length: 20 }).notNull().default("note"),
    direction: varchar("direction", { length: 10 }).notNull().default("outbound"),
    subject: varchar("subject", { length: 255 }).notNull(),
    description: text("description"),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: varchar("created_by", { length: 255 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("interactions_company_idx").on(table.companyId),
    accountIdx: index("interactions_account_idx").on(table.accountId),
    typeIdx: index("interactions_type_idx").on(table.type),
  }),
);
