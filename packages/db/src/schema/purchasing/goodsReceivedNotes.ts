import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  date,
  decimal,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";

import {
  suppliers,
} from "./suppliers.js";

import {
  purchaseOrders,
} from "./purchaseOrders.js";

import {
  users,
} from "../core/users.js";


export const goodsReceivedNotes = pgTable(
  "goods_received_notes",
  {

    id: uuid("id").defaultRandom().primaryKey(),

    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),

    number: varchar("number", { length: 50 }).notNull(),

    purchaseOrderId: uuid("purchase_order_id").references(() => purchaseOrders.id, { onDelete: "set null" }),

    supplierId: uuid("supplier_id").notNull().references(() => suppliers.id, { onDelete: "restrict" }),

    receivedDate: date("received_date").notNull(),

    status: varchar("status", { length: 20 }).notNull().default("draft"),

    deliveryNoteNumber: varchar("delivery_note_number", { length: 100 }),

    receivedBy: uuid("received_by").references(() => users.id, { onDelete: "set null" }),

    notes: text("notes"),

    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),

    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),

  },

  (table) => ({
    companyIdx: index("grn_company_idx").on(table.companyId),
    poIdx: index("grn_po_idx").on(table.purchaseOrderId),
    supplierIdx: index("grn_supplier_idx").on(table.supplierId),
    numberUnique: uniqueIndex("grn_company_number_idx").on(table.companyId, table.number),
  }),
);

export const goodsReceivedNoteLines = pgTable(
  "goods_received_note_lines",
  {

    id: uuid("id").defaultRandom().primaryKey(),

    grnId: uuid("grn_id").notNull().references(() => goodsReceivedNotes.id, { onDelete: "cascade" }),

    description: varchar("description", { length: 500 }).notNull(),

    quantityOrdered: decimal("quantity_ordered", { precision: 10, scale: 2 }).default("0"),

    quantityReceived: decimal("quantity_received", { precision: 10, scale: 2 }).notNull().default("0"),

    quantityAccepted: decimal("quantity_accepted", { precision: 10, scale: 2 }).default("0"),

    quantityRejected: decimal("quantity_rejected", { precision: 10, scale: 2 }).default("0"),

    rejectionReason: text("rejection_reason"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),

  },

  (table) => ({
    grnIdx: index("grn_lines_grn_idx").on(table.grnId),
  }),
);
