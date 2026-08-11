import { pgTable, uuid, varchar, timestamp, index } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";

export const documentShares = pgTable(
  "document_shares",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    documentId: uuid("document_id"),
    folderId: uuid("folder_id"),
    sharedWith: varchar("shared_with", { length: 255 }).notNull(),
    accessLevel: varchar("access_level", { length: 20 }).notNull().default("view"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    companyIdx: index("document_shares_company_idx").on(table.companyId),
    documentIdx: index("document_shares_document_idx").on(table.documentId),
  }),
);
