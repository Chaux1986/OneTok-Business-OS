import { pgTable, uuid, text, timestamp, bigint, varchar, integer, index } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";
import { documents } from "./documents.js";

export const documentVersions = pgTable(
  "document_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    documentId: uuid("document_id").references(() => documents.id, { onDelete: "cascade" }),
    versionNumber: integer("version_number").notNull(),
    storageKey: text("storage_key"),
    fileSize: bigint("file_size", { mode: "number" }),
    uploadedBy: varchar("uploaded_by", { length: 255 }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("document_versions_company_idx").on(table.companyId),
    documentIdx: index("document_versions_document_idx").on(table.documentId),
  }),
);
