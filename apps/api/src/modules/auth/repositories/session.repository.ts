import {
  db,
  sessions,
} from "@onetok/db";

import {
  eq,
  and,
} from "drizzle-orm";


export class SessionRepository {


  async findById(
    id: string,
  ) {

    const [session] =
      await db
        .select()
        .from(sessions)
        .where(
          eq(
            sessions.id,
            id,
          ),
        )
        .limit(1);


    return session ?? null;

  }



  async findByUserId(
    userId: string,
  ) {

    return db
      .select()
      .from(sessions)
      .where(
        eq(
          sessions.userId,
          userId,
        ),
      );

  }



  async findActiveByUserId(
    userId: string,
  ) {

    return db
      .select()
      .from(sessions)
      .where(
        and(
          eq(
            sessions.userId,
            userId,
          ),
          eq(
            sessions.isRevoked,
            false,
          ),
        ),
      );

  }



  async create(
    data: typeof sessions.$inferInsert,
  ) {

    const [session] =
      await db
        .insert(sessions)
        .values(data)
        .returning();


    return session;

  }



  async revoke(
    id: string,
  ) {

    await db
      .update(sessions)
      .set({
        isRevoked: true,
      })
      .where(
        eq(
          sessions.id,
          id,
        ),
      );

  }



  async revokeAllForUser(
    userId: string,
  ) {

    await db
      .update(sessions)
      .set({
        isRevoked: true,
      })
      .where(
        eq(
          sessions.userId,
          userId,
        ),
      );

  }



  async touch(
    id: string,
  ) {

    await db
      .update(sessions)
      .set({
        lastUsedAt: new Date(),
      })
      .where(
        eq(
          sessions.id,
          id,
        ),
      );

  }


}
