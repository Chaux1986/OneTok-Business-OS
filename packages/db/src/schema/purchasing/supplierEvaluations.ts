import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  decimal,
  boolean,
  index,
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


export const supplierEvaluations = pgTable(
  "supplier_evaluations",
  {

    id: uuid("id").defaultRandom().primaryKey(),

    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),

    supplierId: uuid("supplier_id").notNull().references(() => suppliers.id, { onDelete: "cascade" }),

    evaluatedBy: uuid("evaluated_by").references(() => users.id, { onDelete: "set null" }),

    evaluationDate: timestamp("evaluation_date", { withTimezone: true }).notNull().defaultNow(),

    overallRating: decimal("overall_rating", { precision: 3, scale: 1 }),

    notes: text("notes"),

    status: varchar("status", { length: 20 }).notNull().default("draft"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),

    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),

  },

  (table) => ({
    companyIdx: index("supplier_eval_company_idx").on(table.companyId),
    supplierIdx: index("supplier_eval_supplier_idx").on(table.supplierId),
  }),
);

export const supplierEvaluationCriteria = pgTable(
  "supplier_evaluation_criteria",
  {

    id: uuid("id").defaultRandom().primaryKey(),

    evaluationId: uuid("evaluation_id").notNull().references(() => supplierEvaluations.id, { onDelete: "cascade" }),

    criterionName: varchar("criterion_name", { length: 100 }).notNull(),

    score: decimal("score", { precision: 3, scale: 1 }).notNull(),

    maxScore: decimal("max_score", { precision: 3, scale: 1 }).notNull().default("5"),

    comments: text("comments"),

    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),

  },

  (table) => ({
    evalIdx: index("supplier_eval_criteria_eval_idx").on(table.evaluationId),
  }),
);
