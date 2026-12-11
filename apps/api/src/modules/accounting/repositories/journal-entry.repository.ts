import {
  db,
  journalEntries,
  journalLines,
} from "@onetok/db";

import {
  eq,
  and,
  asc,
  desc,
  sql,
  inArray,
  between,
} from "drizzle-orm";

import type {
  PaginationQuery,
} from "../../common/pagination.js";


type Tx =
  Parameters<
    Parameters<typeof db.transaction>[0]
  >[0];


export class JournalEntryRepository {


  async withTransaction<T>(
    fn: (tx: Tx) => Promise<T>,
  ): Promise<T> {

    return db.transaction(fn);

  }


  async findById(
    id: string,
    tx?: Tx,
  ) {

    const client = tx ?? db;

    const [entry] =
      await client
        .select()
        .from(journalEntries)
        .where(
          eq(journalEntries.id, id),
        )
        .limit(1);


    return entry ?? null;

  }


  async findByIdInCompany(
    id: string,
    companyId: string,
    tx?: Tx,
  ) {

    const client = tx ?? db;

    const [entry] =
      await client
        .select()
        .from(journalEntries)
        .where(
          and(
            eq(journalEntries.id, id),
            eq(journalEntries.companyId, companyId),
          ),
        )
        .limit(1);


    return entry ?? null;

  }


  async findLinesByEntryId(
    entryId: string,
    tx?: Tx,
  ) {

    const client = tx ?? db;

    return client
      .select()
      .from(journalLines)
      .where(
        eq(
          journalLines.journalEntryId,
          entryId,
        ),
      );

  }


  async findLinesByEntryIds(
    entryIds: string[],
    tx?: Tx,
  ) {

    if (entryIds.length === 0) {
      return [];
    }

    const client = tx ?? db;

    return client
      .select()
      .from(journalLines)
      .where(
        inArray(
          journalLines.journalEntryId,
          entryIds,
        ),
      );

  }


  async findByCompanyId(
    companyId: string,
    options?: PaginationQuery & {
      fromDate?: string;
      toDate?: string;
    },
    tx?: Tx,
  ) {

    const client = tx ?? db;

    const conditions = [
      eq(
        journalEntries.companyId,
        companyId,
      ),
    ];


    if (options?.status) {
      conditions.push(
        eq(journalEntries.status, options.status),
      );
    }


    if (options?.fromDate) {
      conditions.push(
        sql`${journalEntries.date} >= ${options.fromDate}`,
      );
    }


    if (options?.toDate) {
      conditions.push(
        sql`${journalEntries.date} <= ${options.toDate}`,
      );
    }


    const query = client
      .select()
      .from(journalEntries)
      .where(and(...conditions));

    if (options?.limit) {
      const limit = options.limit;
      const offset =
        ((options.page || 1) - 1) * limit;
      return query
        .limit(limit)
        .offset(offset)
        .orderBy(desc(journalEntries.date));
    }

    return query
      .orderBy(desc(journalEntries.date));

  }


  async countByCompanyId(
    companyId: string,
    options?: {
      status?: string;
      fromDate?: string;
      toDate?: string;
    },
  ) {

    const conditions = [
      eq(
        journalEntries.companyId,
        companyId,
      ),
    ];


    if (options?.status) {
      conditions.push(
        eq(journalEntries.status, options.status),
      );
    }


    if (options?.fromDate) {
      conditions.push(
        sql`${journalEntries.date} >= ${options.fromDate}`,
      );
    }


    if (options?.toDate) {
      conditions.push(
        sql`${journalEntries.date} <= ${options.toDate}`,
      );
    }


    const [result] =
      await db
        .select({
          count:
            sql<number>`count(*)`,
        })
        .from(journalEntries)
        .where(
          and(...conditions),
        );

    return Number(result?.count ?? 0);

  }


  async create(
    data: typeof journalEntries.$inferInsert,
    tx?: Tx,
  ) {

    const client = tx ?? db;

    for (let attempt = 0; attempt < 3; attempt++) {

      try {

        const [entry] =
          await client
            .insert(journalEntries)
            .values(data)
            .returning();


        return entry;

      } catch (error) {

        const code =
          (error as { code?: string }).code;

        if (
          code === "23505" &&
          !tx &&
          attempt < 2 &&
          data.companyId &&
          data.type
        ) {

          data.number =
            await this.getNextNumber(
              data.companyId,
              data.type,
              tx,
            );

          continue;

        }


        throw error;

      }

    }


    throw new Error(
      "Failed to create journal entry: could not allocate a unique number",
    );

  }


  async markPosted(
    id: string,
    tx?: Tx,
  ) {

    const client = tx ?? db;

    const [entry] =
      await client
        .update(journalEntries)
        .set({
          status: "posted",
          postedAt: new Date(),
        })
        .where(
          and(
            eq(journalEntries.id, id),
            eq(journalEntries.status, "draft"),
          ),
        )
        .returning();


    return entry ?? null;

  }


  async markVoided(
    id: string,
    userId: string,
    reason: string,
    tx?: Tx,
  ) {

    const client = tx ?? db;

    const [entry] =
      await client
        .update(journalEntries)
        .set({
          status: "voided",
          voidedAt: new Date(),
          voidedBy: userId,
          voidReason: reason,
        })
        .where(
          and(
            eq(journalEntries.id, id),
            eq(journalEntries.status, "posted"),
          ),
        )
        .returning();


    return entry ?? null;

  }


  async update(
    id: string,
    data: Partial<typeof journalEntries.$inferInsert>,
  ) {

    const [entry] =
      await db
        .update(journalEntries)
        .set(data)
        .where(
          eq(journalEntries.id, id),
        )
        .returning();


    return entry ?? null;

  }


  async createLines(
    lines: typeof journalLines.$inferInsert[],
    tx?: Tx,
  ) {

    const client = tx ?? db;

    return client
      .insert(journalLines)
      .values(lines)
      .returning();

  }


  async getNextNumber(
    companyId: string,
    type: string,
    tx?: Tx,
  ) {

    const client = tx ?? db;

    const prefix = this.numberPrefix(type);

    const pattern =
      sql.raw(`'^${prefix}-'`);


    const result =
      await client
        .select({
          maxNum: sql<string>`COALESCE(
            NULLIF(
              REGEXP_REPLACE(
                ${journalEntries.number},
                ${pattern},
                '',
                'g'
              ),
              ''
            )::int,
            0
          )`,
        })
        .from(journalEntries)
        .where(
          and(
            eq(
              journalEntries.companyId,
              companyId,
            ),
            sql`${journalEntries.number} LIKE ${`${prefix}-%`}`,
          ),
        );


    const nextNum =
      (Number(result[0]?.maxNum ?? 0) + 1)
        .toString()
        .padStart(6, "0");


    return `${prefix}-${nextNum}`;

  }

  private numberPrefix(type: string): string {
    const known: Record<string, string> = {
      general: "GE",
      manual: "MA",
      recurring: "RC",
      reversing: "RV",
      adjusting: "AD",
      closing: "CL",
      opening: "OP",
      billing_invoice: "BI",
      billing_payment: "BP",
    };

    if (known[type]) return known[type];

    const parts = type.split(/[^A-Za-z0-9]+/).filter(Boolean);
    const initials = parts.map((p) => p[0] ?? "").join("").toUpperCase().slice(0, 3);
    const fallback = (initials || type.slice(0, 2)).toUpperCase().replace(/[^A-Z0-9]/g, "");
    return (fallback || "JE").slice(0, 3);
  }


  async getTotalDebitAndCreditForPeriod(
    companyId: string,
    periodId: string,
  ) {

    return db
      .select({
        accountId: journalLines.accountId,
        totalDebit: sql<string>`COALESCE(SUM(${journalLines.debit}::numeric), 0)`,
        totalCredit: sql<string>`COALESCE(SUM(${journalLines.credit}::numeric), 0)`,
      })
      .from(journalLines)
      .innerJoin(
        journalEntries,
        eq(
          journalLines.journalEntryId,
          journalEntries.id,
        ),
      )
      .where(
        and(
          eq(
            journalEntries.companyId,
            companyId,
          ),
          eq(
            journalEntries.periodId,
            periodId,
          ),
          eq(journalEntries.status, "posted"),
        ),
      )
      .groupBy(journalLines.accountId);

  }


  async getTotalDebitAndCreditForDateRange(
    companyId: string,
    fromDate: string,
    toDate: string,
  ) {

    return db
      .select({
        accountId: journalLines.accountId,
        totalDebit: sql<string>`COALESCE(SUM(${journalLines.debit}::numeric), 0)`,
        totalCredit: sql<string>`COALESCE(SUM(${journalLines.credit}::numeric), 0)`,
      })
      .from(journalLines)
      .innerJoin(
        journalEntries,
        eq(
          journalLines.journalEntryId,
          journalEntries.id,
        ),
      )
      .where(
        and(
          eq(
            journalEntries.companyId,
            companyId,
          ),
          sql`${journalEntries.date} >= ${fromDate}`,
          sql`${journalEntries.date} <= ${toDate}`,
          eq(journalEntries.status, "posted"),
        ),
      )
      .groupBy(journalLines.accountId);

  }


}
