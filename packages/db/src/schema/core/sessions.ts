import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  boolean,
  index,
} from "drizzle-orm/pg-core";

import {
  users,
} from "./users.js";


export const sessions = pgTable(
  "sessions",
  {

    id: uuid("id")
      .defaultRandom()
      .primaryKey(),


    userId: uuid("user_id")
      .notNull()
      .references(
        () => users.id,
        {
          onDelete: "cascade",
        }
      ),


    refreshTokenHash: varchar(
      "refresh_token_hash",
      {
        length: 255,
      }
    )
      .notNull(),


    userAgent: varchar(
      "user_agent",
      {
        length: 500,
      }
    ),


    ipAddress: varchar(
      "ip_address",
      {
        length: 100,
      }
    ),


    isRevoked: boolean(
      "is_revoked",
    )
      .notNull()
      .default(false),


    expiresAt: timestamp(
      "expires_at",
      {
        withTimezone: true,
      }
    )
      .notNull(),


    createdAt: timestamp(
      "created_at",
      {
        withTimezone: true,
      }
    )
      .notNull()
      .defaultNow(),

    lastUsedAt: timestamp(
      "last_used_at",
      {
        withTimezone: true,
      }
    ),

  },

  (table) => ({

    userIdx: index(
      "sessions_user_idx"
    )
      .on(
        table.userId
      ),

    tokenHashIdx: index(
      "sessions_token_hash_idx"
    )
      .on(
        table.refreshTokenHash
      ),

  })
);
