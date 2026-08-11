import { pgTable, text, timestamp, date, uuid } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { companies } from "../core/companies.js";
import { fixedAssets } from "./fixedAssets.js";

export const assetTransfers = pgTable("asset_transfers", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  assetId: uuid("asset_id").notNull().references(() => fixedAssets.id, { onDelete: "cascade" }),
  fromLocation: text("from_location"),
  toLocation: text("to_location").notNull(),
  fromDepartment: text("from_department"),
  toDepartment: text("to_department"),
  transferDate: date("transfer_date").notNull(),
  reason: text("reason"),
  authorizedBy: text("authorized_by"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const assetTransferRelations = relations(assetTransfers, ({ one }) => ({
  company: one(companies, { fields: [assetTransfers.companyId], references: [companies.id] }),
  asset: one(fixedAssets, { fields: [assetTransfers.assetId], references: [fixedAssets.id] }),
}));
