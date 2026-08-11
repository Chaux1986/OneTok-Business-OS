import { pgTable, uuid, varchar, timestamp, index } from "drizzle-orm/pg-core";
import { companies } from "../core/companies.js";
import { products } from "./products.js";

export const serialNumbers = pgTable("serial_numbers", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "restrict" }),
  serialNo: varchar("serial_no", { length: 100 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("in_stock"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  companyIdx: index("serial_numbers_company_idx").on(table.companyId),
  productIdx: index("serial_numbers_product_idx").on(table.productId),
  serialUnique: index("serial_numbers_company_serial_idx").on(table.companyId, table.serialNo),
}));
