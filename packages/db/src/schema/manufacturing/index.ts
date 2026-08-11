import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  date,
  integer,
  decimal,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";


export const workOrders = pgTable(
  "work_orders",
  {

    id: uuid("id")
      .defaultRandom()
      .primaryKey(),

    companyId: uuid("company_id")
      .notNull()
      .references(
        () => companies.id,
        { onDelete: "cascade" },
      ),

    number: varchar("number", { length: 50 })
      .notNull(),

    productName: varchar("product_name", { length: 255 })
      .notNull(),

    description: text("description"),

    quantityPlanned: integer("quantity_planned")
      .notNull()
      .default(1),

    quantityProduced: integer("quantity_produced")
      .notNull()
      .default(0),

    status: varchar("status", {
      length: 20,
    })
      .notNull()
      .default("draft"),

    priority: varchar("priority", {
      length: 10,
    })
      .notNull()
      .default("medium"),

    startDate: date("start_date"),

    dueDate: date("due_date"),

    completedDate: date("completed_date"),

    estimatedCost: decimal("estimated_cost", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),

    actualCost: decimal("actual_cost", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),

    notes: text("notes"),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),

  },

  (table) => ({

    companyIdx: index(
      "work_orders_company_idx",
    ).on(table.companyId),

    statusIdx: index(
      "work_orders_status_idx",
    ).on(table.status),

    numberUnique: uniqueIndex(
      "work_orders_company_number_idx",
    ).on(
      table.companyId,
      table.number,
    ),

  }),
);


export const billOfMaterials = pgTable(
  "bill_of_materials",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workOrderId: uuid("work_order_id").notNull().references(() => workOrders.id, { onDelete: "cascade" }),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    itemName: varchar("item_name", { length: 255 }).notNull(),
    description: text("description"),
    quantity: decimal("quantity", { precision: 12, scale: 4 }).notNull().default("1"),
    unit: varchar("unit", { length: 20 }).default("pcs"),
    unitCost: decimal("unit_cost", { precision: 19, scale: 4 }).notNull().default("0"),
    totalCost: decimal("total_cost", { precision: 19, scale: 4 }).notNull().default("0"),
    actualCost: decimal("actual_cost", { precision: 19, scale: 4 }).notNull().default("0"),
    type: varchar("type", { length: 20 }).notNull().default("material"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    workOrderIdx: index("bom_work_order_idx").on(table.workOrderId),
    companyIdx: index("bom_company_idx").on(table.companyId),
  }),
);
