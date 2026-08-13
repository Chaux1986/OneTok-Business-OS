import {
  db,
  accounts,
} from "@onetok/db";

import {
  eq,
  and,
  asc,
  sql,
  inArray,
} from "drizzle-orm";

import type {
  PaginationQuery,
} from "../../common/pagination.js";


type Tx =
  Parameters<
    Parameters<typeof db.transaction>[0]
  >[0];


export class AccountRepository {


  async findById(
    id: string,
  ) {

    const [account] =
      await db
        .select()
        .from(accounts)
        .where(
          eq(accounts.id, id),
        )
        .limit(1);


    return account ?? null;

  }


  async findByIdInCompany(
    id: string,
    companyId: string,
  ) {

    const [account] =
      await db
        .select()
        .from(accounts)
        .where(
          and(
            eq(accounts.id, id),
            eq(accounts.companyId, companyId),
          ),
        )
        .limit(1);


    return account ?? null;

  }


  async findByCompanyId(
    companyId: string,
    pagination?: PaginationQuery,
  ) {

    const query = db
      .select()
      .from(accounts)
      .where(
        eq(accounts.companyId, companyId),
      );

    if (pagination?.limit) {
      const limit = pagination.limit;
      const offset =
        ((pagination.page || 1) - 1) * limit;
      return query
        .limit(limit)
        .offset(offset)
        .orderBy(asc(accounts.code));
    }

    return query.orderBy(asc(accounts.code));

  }


  async findByCodeAndCompany(
    code: string,
    companyId: string,
    tx?: Tx,
  ) {

    const client = tx ?? db;

    const [account] =
      await client
        .select()
        .from(accounts)
        .where(
          and(
            eq(accounts.code, code),
            eq(accounts.companyId, companyId),
          ),
        )
        .limit(1);


    return account ?? null;

  }


  async findByTypeAndCompany(
    type: string,
    companyId: string,
  ) {

    return db
      .select()
      .from(accounts)
      .where(
        and(
          eq(accounts.type, type),
          eq(accounts.companyId, companyId),
        ),
      )
      .orderBy(asc(accounts.code));

  }


  async findChildren(
    parentId: string,
    companyId: string,
  ) {

    return db
      .select()
      .from(accounts)
      .where(
        and(
          eq(accounts.parentId, parentId),
          eq(accounts.companyId, companyId),
        ),
      )
      .orderBy(asc(accounts.code));

  }


  async findByIdsInCompany(
    ids: string[],
    companyId: string,
    tx?: Tx,
  ) {

    if (ids.length === 0) {
      return [];
    }


    const client = tx ?? db;

    return client
      .select()
      .from(accounts)
      .where(
        and(
          inArray(accounts.id, ids),
          eq(accounts.companyId, companyId),
        ),
      );

  }


  async create(
    data: typeof accounts.$inferInsert,
  ) {

    const [account] =
      await db
        .insert(accounts)
        .values(data)
        .returning();


    return account;

  }


  async update(
    id: string,
    data: Partial<typeof accounts.$inferInsert>,
  ) {

    const [account] =
      await db
        .update(accounts)
        .set(data)
        .where(
          eq(accounts.id, id),
        )
        .returning();


    return account ?? null;

  }


  async delete(
    id: string,
  ) {

    await db
      .delete(accounts)
      .where(
        eq(accounts.id, id),
      );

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
        .from(accounts)
        .where(
          eq(
            accounts.companyId,
            companyId,
          ),
        );

    return Number(result?.count ?? 0);

  }


  async getMaxCodeForCompany(
    companyId: string,
  ) {

    const result =
      await db
        .select({
          maxCode: sql<string>`COALESCE(MAX(${accounts.code}), '0')`,
        })
        .from(accounts)
        .where(
          eq(accounts.companyId, companyId),
        );


    return result[0]?.maxCode ?? "0";

  }


}
