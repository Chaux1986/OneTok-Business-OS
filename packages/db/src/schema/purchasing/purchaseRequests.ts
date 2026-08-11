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
  users,
} from "../core/users.js";


export const purchaseRequests = pgTable(
  "purchase_requests",
  {

    id: uuid("id")
      .defaultRandom()
      .primaryKey(),

    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),

    requestedBy: uuid("requested_by")
      .references(() => users.id, { onDelete: "set null" }),

    number: varchar("number", { length: 50 }).notNull(),

    date: date("date").notNull(),

    requiredDate: date("required_date"),

    status: varchar("status", { length: 20 }).notNull().default("draft"),

    priority: varchar("priority", { length: 20 }).default("medium"),

    department: varchar("department", { length: 255 }),

    description: text("description"),

    notes: text("notes"),

    approvedBy: uuid("approved_by").references(() => users.id, { onDelete: "set null" }),

    approvedAt: timestamp("approved_at", { withTimezone: true }),

    purchaseOrderId: uuid("purchase_order_id"),

    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),

    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),

  },

  (table) => ({
    companyIdx: index("purchase_requests_company_idx").on(table.companyId),
    statusIdx: index("purchase_requests_status_idx").on(table.status),
    requesterIdx: index("purchase_requests_requester_idx").on(table.requestedBy),
    numberUnique: uniqueIndex("purchase_requests_company_number_idx").on(table.companyId, table.number),
  }),
);

export const purchaseRequestLines = pgTable(
  "purchase_request_lines",
  {

    id: uuid("id").defaultRandom().primaryKey(),

    purchaseRequestId: uuid("purchase_request_id")
      .notNull()
      .references(() => purchaseRequests.id, { onDelete: "cascade" }),

    description: varchar("description", { length: 500 }).notNull(),

    quantity: decimal("quantity", { precision: 10, scale: 2 }).notNull().default("1"),

    estimatedUnitPrice: decimal("estimated_unit_price", { precision: 19, scale: 4 }).default("0"),

    estimatedTotal: decimal("estimated_total", { precision: 19, scale: 4 }).default("0"),

    notes: text("notes"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),

  },

  (table) => ({
    requestIdx: index("purchase_request_lines_request_idx").on(table.purchaseRequestId),
  }),
);
