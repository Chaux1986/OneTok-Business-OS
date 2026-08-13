import { pgTable, uuid, varchar, text, timestamp, date, integer, index, check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { projects } from "./index.js";
import { companies } from "../core/companies.js";

export const projectMilestones = pgTable(
  "project_milestones",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    dueDate: date("due_date"),
    completedDate: date("completed_date"),
    status: varchar("status", { length: 20 }).notNull().default("pending"),
    progress: integer("progress").notNull().default(0),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    projectIdx: index("project_milestones_project_idx").on(table.projectId),
    statusIdx: index("project_milestones_status_idx").on(table.status),
    statusCheck: check("project_milestones_status_check", sql`${table.status} IN ('pending', 'in_progress', 'completed')`),
  }),
);
