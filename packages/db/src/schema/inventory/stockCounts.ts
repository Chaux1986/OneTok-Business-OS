import { pgTable, uuid, varchar, text, timestamp, integer, decimal, index, check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { companies } from "../core/companies.js";
import { products } from "./products.js";
import { warehouses } from "./warehouses.js";
import { branches } from "../core/branches.js";
import { users } from "../core/users.js";

export const stockCounts = pgTable("stock_counts", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  warehouseId: uuid("warehouse_id").notNull().references(() => warehouses.id, { onDelete: "restrict" }),
  branchId: uuid("branch_id").notNull().references(() => branches.id, { onDelete: "restrict" }),
  countDate: varchar("count_date", { length: 20 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("draft"),
  notes: text("notes"),
  countedBy: uuid("counted_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  companyIdx: index("stock_counts_company_idx").on(table.companyId),
  warehouseIdx: index("stock_counts_warehouse_idx").on(table.warehouseId),
  branchIdx: index("stock_counts_branch_idx").on(table.branchId),
  statusCheck: check("stock_counts_status_check", sql`${table.status} IN ('draft', 'completed')`),
}));

export const stockCountItems = pgTable("stock_count_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  countId: uuid("count_id").notNull().references(() => stockCounts.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "restrict" }),
  systemQuantity: integer("system_quantity").notNull().default(0),
  countedQuantity: integer("counted_quantity").notNull().default(0),
  difference: integer("difference").notNull().default(0),
  notes: text("notes"),
}, (table) => ({
  countIdx: index("stock_count_items_count_idx").on(table.countId),
  productIdx: index("stock_count_items_product_idx").on(table.productId),
}));
