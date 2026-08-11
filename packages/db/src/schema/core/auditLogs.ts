import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  jsonb,
  index,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "./companies.js";

import {
  users,
} from "./users.js";


export const auditLogs = pgTable(
  "audit_logs",
  {

    id: uuid("id")
      .defaultRandom()
      .primaryKey(),


    companyId: uuid("company_id")
      .notNull()
      .references(
        () => companies.id,
        {
          onDelete: "cascade",
        }
      ),


    userId: uuid("user_id")
      .references(
        () => users.id,
        {
          onDelete: "set null",
        }
      ),


    action: varchar(
      "action",
      {
        length: 100,
      }
    )
      .notNull(),


    entityType: varchar(
      "entity_type",
      {
        length: 100,
      }
    )
      .notNull(),


    entityId: uuid(
      "entity_id"
    ),


    description: text(
      "description"
    ),


    metadata: jsonb(
      "metadata"
    ),


    ipAddress: varchar(
      "ip_address",
      {
        length: 45,
      }
    ),


    userAgent: text(
      "user_agent"
    ),


    createdAt: timestamp(
      "created_at",
      {
        withTimezone: true,
      }
    )
      .notNull()
      .defaultNow(),

  },


  (table) => ({

    companyIdx: index(
      "audit_logs_company_idx"
    )
      .on(
        table.companyId
      ),


    userIdx: index(
      "audit_logs_user_idx"
    )
      .on(
        table.userId
      ),


    entityIdx: index(
      "audit_logs_entity_idx"
    )
      .on(
        table.entityType,
        table.entityId
      ),


  })
);
