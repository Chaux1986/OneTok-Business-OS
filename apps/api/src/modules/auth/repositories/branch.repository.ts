import {
  db,
  branches,
} from "@onetok/db";

import {
  eq,
  and,
} from "drizzle-orm";


export class BranchRepository {


  async findById(
    id: string,
  ) {

    const [branch] =
      await db
        .select()
        .from(branches)
        .where(
          eq(
            branches.id,
            id,
          ),
        )
        .limit(1);


    return branch ?? null;

  }


  async findByIdInCompany(
    id: string,
    companyId: string,
  ) {

    const [branch] =
      await db
        .select()
        .from(branches)
        .where(
          and(
            eq(
              branches.id,
              id,
            ),
            eq(
              branches.companyId,
              companyId,
            ),
          ),
        )
        .limit(1);


    return branch ?? null;

  }


  async findByCompanyId(
    companyId: string,
  ) {

    return db
      .select()
      .from(branches)
      .where(
        eq(
          branches.companyId,
          companyId,
        ),
      );

  }


  async findByCodeAndCompany(
    code: string,
    companyId: string,
  ) {

    const [branch] =
      await db
        .select()
        .from(branches)
        .where(
          and(
            eq(
              branches.code,
              code,
            ),
            eq(
              branches.companyId,
              companyId,
            ),
          ),
        )
        .limit(1);


    return branch ?? null;

  }


  async create(
    data: typeof branches.$inferInsert,
  ) {

    const [branch] =
      await db
        .insert(branches)
        .values(data)
        .returning();


    return branch;

  }


  async update(
    id: string,
    data: Partial<typeof branches.$inferInsert>,
  ) {

    const [branch] =
      await db
        .update(branches)
        .set(data)
        .where(
          eq(
            branches.id,
            id,
          ),
        )
        .returning();


    return branch ?? null;

  }


  async delete(
    id: string,
  ) {

    await db
      .delete(branches)
      .where(
        eq(
          branches.id,
          id,
        ),
      );

  }


}


export const branchRepository =
  new BranchRepository();
