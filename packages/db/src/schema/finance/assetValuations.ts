import { pgTable, text, timestamp, date, uuid, decimal } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { companies } from "../core/companies.js";
import { fixedAssets } from "./fixedAssets.js";

export const assetValuations = pgTable("asset_valuations", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  assetId: uuid("asset_id").notNull().references(() => fixedAssets.id, { onDelete: "cascade" }),
  valuationDate: date("valuation_date").notNull(),
  previousValue: decimal("previous_value", { precision: 19, scale: 4 }),
  newValue: decimal("new_value", { precision: 19, scale: 4 }).notNull(),
  changeAmount: decimal("change_amount", { precision: 19, scale: 4 }),
  changePercent: decimal("change_percent", { precision: 19, scale: 4 }),
  valuationMethod: text("valuation_method"),
  performedBy: text("performed_by"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const assetValuationRelations = relations(assetValuations, ({ one }) => ({
  company: one(companies, { fields: [assetValuations.companyId], references: [companies.id] }),
  asset: one(fixedAssets, { fields: [assetValuations.assetId], references: [fixedAssets.id] }),
}));
