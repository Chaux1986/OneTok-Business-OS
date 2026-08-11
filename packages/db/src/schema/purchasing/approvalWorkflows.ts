import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  integer,
  decimal,
  index,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";

import {
  users,
} from "../core/users.js";

export const approvalWorkflows = pgTable(
  "approval_workflows",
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

    name: varchar("name", { length: 255 })
      .notNull(),

    description: text("description"),

    documentType: varchar("document_type", { length: 50 })
      .notNull(),

    conditionField: varchar("condition_field", { length: 50 }),

    conditionOperator: varchar("condition_operator", { length: 20 }),

    conditionValue: varchar("condition_value", { length: 100 }),

    status: varchar("status", { length: 20 })
      .notNull()
      .default("active"),

    createdBy: uuid("created_by")
      .references(
        () => users.id,
        { onDelete: "set null" },
      ),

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
      "approval_workflows_company_idx",
    ).on(table.companyId),

    docTypeIdx: index(
      "approval_workflows_doc_type_idx",
    ).on(table.documentType),
  }),
);

export const approvalWorkflowSteps = pgTable(
  "approval_workflow_steps",
  {
    id: uuid("id")
      .defaultRandom()
      .primaryKey(),

    workflowId: uuid("workflow_id")
      .notNull()
      .references(
        () => approvalWorkflows.id,
        { onDelete: "cascade" },
      ),

    stepOrder: integer("step_order")
      .notNull(),

    approverType: varchar("approver_type", { length: 20 })
      .notNull(),

    approverId: uuid("approver_id")
      .notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },

  (table) => ({
    workflowIdx: index(
      "approval_workflow_steps_workflow_idx",
    ).on(table.workflowId),
  }),
);

export const approvalRequests = pgTable(
  "approval_requests",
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

    workflowId: uuid("workflow_id")
      .notNull()
      .references(
        () => approvalWorkflows.id,
        { onDelete: "restrict" },
      ),

    documentType: varchar("document_type", { length: 50 })
      .notNull(),

    documentId: uuid("document_id")
      .notNull(),

    status: varchar("status", { length: 20 })
      .notNull()
      .default("pending"),

    currentStep: integer("current_step")
      .notNull()
      .default(1),

    requestedBy: uuid("requested_by")
      .references(
        () => users.id,
        { onDelete: "set null" },
      ),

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
      "approval_requests_company_idx",
    ).on(table.companyId),

    docTypeIdx: index(
      "approval_requests_doc_type_idx",
    ).on(table.documentType),

    documentIdx: index(
      "approval_requests_document_idx",
    ).on(table.documentId),

    statusIdx: index(
      "approval_requests_status_idx",
    ).on(table.status),
  }),
);

export const approvalRequestActions = pgTable(
  "approval_request_actions",
  {
    id: uuid("id")
      .defaultRandom()
      .primaryKey(),

    requestId: uuid("request_id")
      .notNull()
      .references(
        () => approvalRequests.id,
        { onDelete: "cascade" },
      ),

    stepOrder: integer("step_order")
      .notNull(),

    action: varchar("action", { length: 20 })
      .notNull(),

    comment: text("comment"),

    actionedBy: uuid("actioned_by")
      .references(
        () => users.id,
        { onDelete: "set null" },
      ),

    createdAt: timestamp("created_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
  },

  (table) => ({
    requestIdx: index(
      "approval_request_actions_request_idx",
    ).on(table.requestId),
  }),
);
