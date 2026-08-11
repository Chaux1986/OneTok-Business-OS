import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  date,
  boolean,
  integer,
  decimal,
  index,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "../core/companies.js";

import { pipelineStages } from "./pipelines.js";


export const contacts = pgTable(
  "contacts",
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

    firstName: varchar("first_name", { length: 100 })
      .notNull(),

    lastName: varchar("last_name", { length: 100 })
      .notNull(),

    email: varchar("email", { length: 255 }),

    phone: varchar("phone", { length: 50 }),

    company: varchar("company", { length: 255 }),

    position: varchar("position", { length: 255 }),

    address: text("address"),

    type: varchar("type", {
      length: 20,
    })
      .notNull()
      .default("contact"),

    isActive: boolean("is_active")
      .notNull()
      .default(true),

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
      "contacts_company_idx",
    ).on(table.companyId),

    typeIdx: index(
      "contacts_type_idx",
    ).on(table.type),

  }),
);


export const leads = pgTable(
  "leads",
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

    contactId: uuid("contact_id")
      .references(
        () => contacts.id,
        { onDelete: "set null" },
      ),

    pipelineStageId: uuid("pipeline_stage_id")
      .references(
        () => pipelineStages.id,
        { onDelete: "set null" },
      ),

    title: varchar("title", { length: 255 })
      .notNull(),

    value: decimal("value", {
      precision: 19,
      scale: 4,
    })
      .notNull()
      .default("0"),

    currency: varchar("currency", {
      length: 3,
    })
      .default("PGK"),

    status: varchar("status", {
      length: 20,
    })
      .notNull()
      .default("new"),

    source: varchar("source", {
      length: 50,
    }),

    assignedTo: varchar("assigned_to", {
      length: 255,
    }),

    expectedCloseDate: date("expected_close_date"),

    description: text("description"),

    isActive: boolean("is_active")
      .notNull()
      .default(true),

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
      "leads_company_idx",
    ).on(table.companyId),

    contactIdx: index(
      "leads_contact_idx",
    ).on(table.contactId),

    statusIdx: index(
      "leads_status_idx",
    ).on(table.status),

  }),
);


export const activities = pgTable(
  "activities",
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

    leadId: uuid("lead_id")
      .references(
        () => leads.id,
        { onDelete: "cascade" },
      ),

    contactId: uuid("contact_id")
      .references(
        () => contacts.id,
        { onDelete: "cascade" },
      ),

    type: varchar("type", {
      length: 20,
    })
      .notNull(),

    subject: varchar("subject", { length: 255 })
      .notNull(),

    description: text("description"),

    dueDate: date("due_date"),

    completed: boolean("completed")
      .notNull()
      .default(false),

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
      "activities_company_idx",
    ).on(table.companyId),

    leadIdx: index(
      "activities_lead_idx",
    ).on(table.leadId),

    contactIdx: index(
      "activities_contact_idx",
    ).on(table.contactId),

  }),
);

export { pipelines, pipelineStages } from "./pipelines.js";
export { crmAccounts } from "./accounts.js";
export { deals } from "./deals.js";
export { interactions } from "./interactions.js";
export { segments } from "./segments.js";
export { campaigns } from "./campaigns.js";
