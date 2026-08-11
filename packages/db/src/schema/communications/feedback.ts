import { pgTable, uuid, varchar, integer, text, timestamp, index } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";

export const feedback = pgTable(
  "feedback",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    customerName: varchar("customer_name", { length: 255 }),
    subject: varchar("subject", { length: 255 }),
    rating: integer("rating").notNull().default(0),
    comments: text("comments"),
    status: varchar("status", { length: 20 }).notNull().default("new"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("feedback_company_idx").on(table.companyId),
    statusIdx: index("feedback_status_idx").on(table.status),
  }),
);
