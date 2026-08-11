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
  users,
} from "../core/users.js";


export const rfqs = pgTable(
  "rfqs",
  {

    id: uuid("id").defaultRandom().primaryKey(),

    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),

    number: varchar("number", { length: 50 }).notNull(),

    title: varchar("title", { length: 255 }).notNull(),

    description: text("description"),

    status: varchar("status", { length: 20 }).notNull().default("draft"),

    issueDate: date("issue_date").notNull(),

    closingDate: date("closing_date"),

    currency: varchar("currency", { length: 3 }).default("PGK"),

    notes: text("notes"),

    awardedTo: uuid("awarded_to").references(() => suppliers.id, { onDelete: "set null" }),

    awardedAt: timestamp("awarded_at", { withTimezone: true }),

    purchaseOrderId: uuid("purchase_order_id"),

    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),

    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),

  },

  (table) => ({
    companyIdx: index("rfqs_company_idx").on(table.companyId),
    statusIdx: index("rfqs_status_idx").on(table.status),
    numberUnique: uniqueIndex("rfqs_company_number_idx").on(table.companyId, table.number),
  }),
);

export const rfqLines = pgTable(
  "rfq_lines",
  {

    id: uuid("id").defaultRandom().primaryKey(),

    rfqId: uuid("rfq_id").notNull().references(() => rfqs.id, { onDelete: "cascade" }),

    description: varchar("description", { length: 500 }).notNull(),

    quantity: decimal("quantity", { precision: 10, scale: 2 }).notNull().default("1"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),

  },

  (table) => ({
    rfqIdx: index("rfq_lines_rfq_idx").on(table.rfqId),
  }),
);

export const rfqResponses = pgTable(
  "rfq_responses",
  {

    id: uuid("id").defaultRandom().primaryKey(),

    rfqId: uuid("rfq_id").notNull().references(() => rfqs.id, { onDelete: "cascade" }),

    supplierId: uuid("supplier_id").notNull().references(() => suppliers.id, { onDelete: "restrict" }),

    status: varchar("status", { length: 20 }).notNull().default("submitted"),

    submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),

    notes: text("notes"),

    totalAmount: decimal("total_amount", { precision: 19, scale: 4 }).default("0"),

    currency: varchar("currency", { length: 3 }).default("PGK"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),

  },

  (table) => ({
    rfqIdx: index("rfq_responses_rfq_idx").on(table.rfqId),
    supplierIdx: index("rfq_responses_supplier_idx").on(table.supplierId),
    responseUnique: uniqueIndex("rfq_responses_rfq_supplier_idx").on(table.rfqId, table.supplierId),
  }),
);
