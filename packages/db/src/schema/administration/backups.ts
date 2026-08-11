import { pgTable, uuid, varchar, text, timestamp, index } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";

export const backupJobs = pgTable(
  "backup_jobs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    backupType: varchar("backup_type", { length: 50 }),
    schedule: varchar("schedule", { length: 100 }),
    status: varchar("status", { length: 20 }).notNull().default("idle"),
    lastBackupAt: timestamp("last_backup_at", { withTimezone: true }),
    location: text("location"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("backup_jobs_company_idx").on(table.companyId),
  }),
);
