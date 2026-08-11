import {
  db,
  accountingPeriods,
} from "@onetok/db";

import {
  eq,
  and,
  asc,
  sql,
} from "drizzle-orm";


export class AccountingPeriodRepository {


  async findById(
    id: string,
  ) {

    const [period] =
      await db
        .select()
        .from(accountingPeriods)
        .where(
          eq(accountingPeriods.id, id),
        )
        .limit(1);


    return period ?? null;

  }


  async findByCompanyId(
    companyId: string,
  ) {

    return db
      .select()
      .from(accountingPeriods)
      .where(
        eq(
          accountingPeriods.companyId,
          companyId,
        ),
      )
      .orderBy(asc(accountingPeriods.startDate));

  }


  async findOpenPeriodForDate(
    companyId: string,
    date: string,
  ) {

    const [period] =
      await db
        .select()
        .from(accountingPeriods)
        .where(
          and(
            eq(
              accountingPeriods.companyId,
              companyId,
            ),
            eq(accountingPeriods.status, "open"),
            sql`${accountingPeriods.startDate} <= ${date}`,
            sql`${accountingPeriods.endDate} >= ${date}`,
          ),
        )
        .limit(1);


    return period ?? null;

  }


  async create(
    data: typeof accountingPeriods.$inferInsert,
  ) {

    const [period] =
      await db
        .insert(accountingPeriods)
        .values(data)
        .returning();


    return period;

  }


  async update(
    id: string,
    data: Partial<typeof accountingPeriods.$inferInsert>,
  ) {

    const [period] =
      await db
        .update(accountingPeriods)
        .set(data)
        .where(
          eq(accountingPeriods.id, id),
        )
        .returning();


    return period ?? null;

  }


}
