import {
  db,
  companies,
} from "@onetok/db";

import {
  eq,
} from "drizzle-orm";

export class CompanyRepository {

  async findById(
    id: string,
  ) {

    const [company] =
      await db
        .select()
        .from(companies)
        .where(
          eq(
            companies.id,
            id,
          ),
        )
        .limit(1);

    return company ?? null;

  }


  async create(
    data: typeof companies.$inferInsert,
  ) {

    const [company] =
      await db
        .insert(companies)
        .values(data)
        .returning();

    return company;

  }


  async update(
    id: string,
    data: Partial<typeof companies.$inferInsert>,
  ) {

    const [company] =
      await db
        .update(companies)
        .set(data)
        .where(
          eq(
            companies.id,
            id,
          ),
        )
        .returning();

    return company ?? null;

  }

}

export const companyRepository =
  new CompanyRepository();
