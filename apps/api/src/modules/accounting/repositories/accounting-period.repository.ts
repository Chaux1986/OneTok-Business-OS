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


type Tx =
  Parameters<
    Parameters<typeof db.transaction>[0]
  >[0];


export class AccountingPeriodRepository {


  async findById(
    id: string,
    tx?: Tx,
  ) {

    const client = tx ?? db;

    const [period] =
      await client
        .select()
        .from(accountingPeriods)
        .where(
          eq(accountingPeriods.id, id),
        )
        .limit(1);


    return period ?? null;

  }


  async findByIdInCompany(
    id: string,
    companyId: string,
    tx?: Tx,
  ) {

    const client = tx ?? db;

    const [period] =
      await client
        .select()
        .from(accountingPeriods)
        .where(
          and(
            eq(accountingPeriods.id, id),
            eq(accountingPeriods.companyId, companyId),
          ),
        )
        .limit(1);


    return period ?? null;

  }


  async findByIdInCompanyForUpdate(
    id: string,
    companyId: string,
    tx?: Tx,
  ) {

    const client = tx ?? db;

    const [period] =
      await client
        .select()
        .from(accountingPeriods)
        .where(
          and(
            eq(accountingPeriods.id, id),
            eq(accountingPeriods.companyId, companyId),
          ),
        )
        .limit(1)
        .for("update");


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
    tx?: Tx,
  ) {

    const client = tx ?? db;

    const [period] =
      await client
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
    tx?: Tx,
  ) {

    const client = tx ?? db;

    const [period] =
      await client
        .update(accountingPeriods)
        .set(data)
        .where(
          eq(accountingPeriods.id, id),
        )
        .returning();


    return period ?? null;

  }


  async closeIfOpen(
    id: string,
    companyId: string,
    closedAt: Date,
    closedBy: string,
    tx?: Tx,
  ) {

    const client = tx ?? db;

    const [period] =
      await client
        .update(accountingPeriods)
        .set({
          status: "closed",
          closedAt,
          closedBy,
        })
        .where(
          and(
            eq(accountingPeriods.id, id),
            eq(accountingPeriods.companyId, companyId),
            eq(accountingPeriods.status, "open"),
          ),
        )
        .returning();


    return period ?? null;

  }


  async withTransaction<T>(
    fn: (tx: Tx) => Promise<T>,
  ): Promise<T> {

    return db.transaction(fn);

  }


}
