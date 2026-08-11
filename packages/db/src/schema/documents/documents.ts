import { pgTable, uuid, varchar, text, timestamp, bigint, integer, boolean, index } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";
import { documentFolders } from "./folders.js";

export const documents = pgTable(
  "documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    folderId: uuid("folder_id").references(() => documentFolders.id, { onDelete: "set null" }),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    fileType: varchar("file_type", { length: 50 }),
    fileSize: bigint("file_size", { mode: "number" }),
    storageKey: text("storage_key"),
    uploadedBy: varchar("uploaded_by", { length: 255 }),
    version: integer("version").notNull().default(1),
    isArchived: boolean("is_archived").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("documents_company_idx").on(table.companyId),
    folderIdx: index("documents_folder_idx").on(table.folderId),
  }),
);
