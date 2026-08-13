import {
  db,
  users,
} from "@onetok/db";

import {
  eq,
  and,
  sql,
} from "drizzle-orm";

import type {
  PaginationQuery,
} from "../../common/pagination.js";


export class UserRepository {


  async findByEmail(
    email: string,
  ) {

    const [user] =
      await db
        .select()
        .from(users)
        .where(
          eq(
            users.email,
            email,
          ),
        )
        .orderBy(
          users.createdAt,
        )
        .limit(1);


    return user ?? null;

  }


  async findAllByEmail(
    email: string,
  ) {

    return db
      .select()
      .from(users)
      .where(
        eq(
          users.email,
          email,
        ),
      )
      .orderBy(
        users.createdAt,
      );

  }


  async findByCompanyIdAndEmail(
    companyId: string,
    email: string,
  ) {

    const [user] =
      await db
        .select()
        .from(users)
        .where(
          and(
            eq(
              users.companyId,
              companyId,
            ),
            eq(
              users.email,
              email,
            ),
          ),
        )
        .limit(1);


    return user ?? null;

  }



  async findById(
    id: string,
  ) {

    const [user] =
      await db
        .select()
        .from(users)
        .where(
          eq(
            users.id,
            id,
          ),
        )
        .limit(1);


    return user ?? null;

  }


  async findByIdInCompany(
    id: string,
    companyId: string,
  ) {

    const [user] =
      await db
        .select()
        .from(users)
        .where(
          and(
            eq(
              users.id,
              id,
            ),
            eq(
              users.companyId,
              companyId,
            ),
          ),
        )
        .limit(1);


    return user ?? null;

  }



  async findByCompanyId(
    companyId: string,
    pagination?: PaginationQuery,
  ) {

    const query = db
      .select()
      .from(users)
      .where(
        eq(
          users.companyId,
          companyId,
        ),
      );

    if (pagination?.limit) {
      const limit = pagination.limit;
      const offset =
        ((pagination.page || 1) - 1) * limit;
      return query
        .limit(limit)
        .offset(offset);
    }

    return query;

  }


  async countByCompanyId(
    companyId: string,
  ) {

    const [result] =
      await db
        .select({
          count:
            sql<number>`count(*)`,
        })
        .from(users)
        .where(
          eq(
            users.companyId,
            companyId,
          ),
        );

    return Number(result?.count ?? 0);

  }



  async findByIdWithCompany(
    id: string,
  ) {

    const [user] =
      await db
        .select()
        .from(users)
        .where(
          eq(
            users.id,
            id,
          ),
        )
        .limit(1);


    return user ?? null;

  }



  async create(
    data: typeof users.$inferInsert,
  ) {

    const [user] =
      await db
        .insert(users)
        .values(data)
        .returning();


    return user;

  }



  async update(
    id: string,
    data: Partial<typeof users.$inferInsert>,
  ) {

    const [user] =
      await db
        .update(users)
        .set(data)
        .where(
          eq(
            users.id,
            id,
          ),
        )
        .returning();


    return user ?? null;

  }



  async delete(
    id: string,
  ) {

    await db
      .delete(users)
      .where(
        eq(
          users.id,
          id,
        ),
      );

  }


}


export const userRepository =
  new UserRepository();
