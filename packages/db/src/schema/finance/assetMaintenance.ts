import { pgTable, text, timestamp, date, uuid, decimal } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { companies } from "../core/companies.js";
import { fixedAssets } from "./fixedAssets.js";

export const assetMaintenance = pgTable("asset_maintenance", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  assetId: uuid("asset_id").notNull().references(() => fixedAssets.id, { onDelete: "cascade" }),
  maintenanceDate: date("maintenance_date").notNull(),
  maintenanceType: text("maintenance_type").notNull(),
  description: text("description"),
  cost: decimal("cost", { precision: 19, scale: 4 }).default("0"),
  provider: text("provider"),
  notes: text("notes"),
  nextMaintenanceDate: date("next_maintenance_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const assetMaintenanceRelations = relations(assetMaintenance, ({ one }) => ({
  company: one(companies, { fields: [assetMaintenance.companyId], references: [companies.id] }),
  asset: one(fixedAssets, { fields: [assetMaintenance.assetId], references: [fixedAssets.id] }),
}));
