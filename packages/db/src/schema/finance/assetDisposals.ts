import { pgTable, text, timestamp, date, uuid, decimal } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { companies } from "../core/companies.js";
import { fixedAssets } from "./fixedAssets.js";

export const assetDisposals = pgTable("asset_disposals", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  assetId: uuid("asset_id").notNull().references(() => fixedAssets.id, { onDelete: "cascade" }),
  disposalDate: date("disposal_date").notNull(),
  disposalMethod: text("disposal_method").notNull(),
  proceeds: decimal("proceeds", { precision: 19, scale: 4 }).default("0"),
  cost: decimal("cost", { precision: 19, scale: 4 }),
  gainLoss: decimal("gain_loss", { precision: 19, scale: 4 }),
  reason: text("reason"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const assetDisposalRelations = relations(assetDisposals, ({ one }) => ({
  company: one(companies, { fields: [assetDisposals.companyId], references: [companies.id] }),
  asset: one(fixedAssets, { fields: [assetDisposals.assetId], references: [fixedAssets.id] }),
}));
