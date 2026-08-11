import { pgTable, uuid, varchar, text, timestamp, index } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";

export const loginSessions = pgTable(
  "login_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    username: varchar("username", { length: 255 }),
    ipAddress: varchar("ip_address", { length: 50 }),
    userAgent: text("user_agent"),
    loginTime: timestamp("login_time", { withTimezone: true }).notNull().defaultNow(),
    logoutTime: timestamp("logout_time", { withTimezone: true }),
    status: varchar("status", { length: 20 }).notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("login_sessions_company_idx").on(table.companyId),
    usernameIdx: index("login_sessions_username_idx").on(table.username),
  }),
);
