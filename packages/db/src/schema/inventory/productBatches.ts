import { pgTable, uuid, varchar, text, timestamp, decimal, integer, date, index } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";
import { products } from "./products.js";
import { warehouses } from "./warehouses.js";

export const productBatches = pgTable("product_batches", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "restrict" }),
  warehouseId: uuid("warehouse_id").notNull().references(() => warehouses.id, { onDelete: "restrict" }),
  batchNo: varchar("batch_no", { length: 100 }).notNull(),
  expiryDate: date("expiry_date"),
  quantity: integer("quantity").notNull().default(0),
  costPrice: decimal("cost_price", { precision: 19, scale: 4 }).notNull().default("0"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  companyIdx: index("product_batches_company_idx").on(table.companyId),
  productIdx: index("product_batches_product_idx").on(table.productId),
  batchUnique: index("product_batches_company_batch_idx").on(table.companyId, table.batchNo, table.productId),
}));
