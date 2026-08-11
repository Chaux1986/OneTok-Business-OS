import {
  pgTable,
  uuid,
  varchar,
  boolean,
  text,
  timestamp,
  index,
} from "drizzle-orm/pg-core";

import {
  companies,
} from "./companies.js";

import {
  users,
} from "./users.js";


export const loginAttempts = pgTable(
  "login_attempts",
  {

    id: uuid("id")
      .defaultRandom()
      .primaryKey(),


    companyId: uuid("company_id")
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


    email: varchar(
      "email",
      {
        length: 255,
      }
    )
      .notNull(),


    success: boolean(
      "success"
    )
      .notNull()
      .default(false),


    failureReason: varchar(
      "failure_reason",
      {
        length: 255,
      }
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

    emailIdx: index(
      "login_attempts_email_idx"
    )
      .on(
        table.email
      ),


    userIdx: index(
      "login_attempts_user_idx"
    )
      .on(
        table.userId
      ),


    companyIdx: index(
      "login_attempts_company_idx"
    )
      .on(
        table.companyId
      ),

  })
);
