import { pgTable, text, timestamp, uuid, boolean, decimal } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { companies } from "../core/companies.js";

export const assetCategories = pgTable("asset_categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  description: text("description"),
  depreciationMethod: text("depreciation_method"),
  usefulLifeMonths: decimal("useful_life_months", { precision: 5, scale: 0 }),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const assetCategoryRelations = relations(assetCategories, ({ one }) => ({
  company: one(companies, { fields: [assetCategories.companyId], references: [companies.id] }),
}));
