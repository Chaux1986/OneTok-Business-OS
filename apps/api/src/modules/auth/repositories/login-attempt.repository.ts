import {
  db,
  loginAttempts,
} from "@onetok/db";

import {
  eq,
  and,
  desc,
  count,
  gte,
} from "drizzle-orm";


export class LoginAttemptRepository {


  async create(
    data: typeof loginAttempts.$inferInsert,
  ) {

    const [attempt] =
      await db
        .insert(loginAttempts)
        .values(data)
        .returning();


    return attempt;

  }



  async findByEmail(
    email: string,
    limit: number = 10,
  ) {

    return db
      .select()
      .from(loginAttempts)
      .where(
        eq(
          loginAttempts.email,
          email,
        ),
      )
      .orderBy(
        desc(
          loginAttempts.createdAt,
        ),
      )
      .limit(limit);

  }



  async countRecentFailures(
    email: string,
    since: Date,
  ) {

    const [result] =
      await db
        .select({
          count: count(),
        })
        .from(loginAttempts)
        .where(
          and(
            eq(
              loginAttempts.email,
              email,
            ),
            eq(
              loginAttempts.success,
              false,
            ),
            gte(
              loginAttempts.createdAt,
              since,
            ),
          ),
        );


    return result?.count ?? 0;

  }


}
