import {
  db,
  accountBalances,
  accountingPeriods,
} from "@onetok/db";

import {
  eq,
  and,
  sql,
} from "drizzle-orm";


type Tx =
  Parameters<
    Parameters<typeof db.transaction>[0]
  >[0];


export class AccountBalanceRepository {


  async findByAccountAndPeriod(
    accountId: string,
    periodId: string,
  ) {

    const [balance] =
      await db
        .select()
        .from(accountBalances)
        .where(
          and(
            eq(
              accountBalances.accountId,
              accountId,
            ),
            eq(
              accountBalances.periodId,
              periodId,
            ),
          ),
        )
        .limit(1);


    return balance ?? null;

  }


  async findByCompanyIdAndPeriod(
    companyId: string,
    periodId: string,
  ) {

    return db
      .select()
      .from(accountBalances)
      .where(
        and(
          eq(
            accountBalances.companyId,
            companyId,
          ),
          eq(
            accountBalances.periodId,
            periodId,
          ),
        ),
      );

  }


  async applyActivity(
    data: {
      companyId: string;
      accountId: string;
      periodId: string;
      debit: string;
      credit: string;
      isDebitNormal: boolean;
    },
    tx?: Tx,
  ) {

    const client = tx ?? db;

    const { companyId, accountId, periodId, debit, credit } =
      data;

    const debitDelta = sql`${debit}::numeric`;
    const creditDelta = sql`${credit}::numeric`;

    const priorDebit = sql`COALESCE((
      SELECT prev.closing_debit
      FROM ${accountBalances} prev
      INNER JOIN ${accountingPeriods} prevPeriod
        ON prevPeriod.id = prev.period_id
      INNER JOIN ${accountingPeriods} curPeriod
        ON curPeriod.id = ${periodId}
      WHERE prev.account_id = ${accountId}
        AND prevPeriod.company_id = curPeriod.company_id
        AND prevPeriod.end_date < curPeriod.start_date
      ORDER BY prevPeriod.end_date DESC
      LIMIT 1
    ), 0)::numeric`;

    const priorCredit = sql`COALESCE((
      SELECT prev.closing_credit
      FROM ${accountBalances} prev
      INNER JOIN ${accountingPeriods} prevPeriod
        ON prevPeriod.id = prev.period_id
      INNER JOIN ${accountingPeriods} curPeriod
        ON curPeriod.id = ${periodId}
      WHERE prev.account_id = ${accountId}
        AND prevPeriod.company_id = curPeriod.company_id
        AND prevPeriod.end_date < curPeriod.start_date
      ORDER BY prevPeriod.end_date DESC
      LIMIT 1
    ), 0)::numeric`;

    return client
      .insert(accountBalances)
      .values({
        companyId,
        accountId,
        periodId,
        openingDebit: priorDebit,
        openingCredit: priorCredit,
        periodDebit: debitDelta,
        periodCredit: creditDelta,
        closingDebit: sql`GREATEST(${priorDebit} + ${debitDelta} - ${priorCredit} - ${creditDelta}, 0)`,
        closingCredit: sql`GREATEST(${priorCredit} + ${creditDelta} - ${priorDebit} - ${debitDelta}, 0)`,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [
          accountBalances.accountId,
          accountBalances.periodId,
        ],
        set: {
          periodDebit:
            sql`${accountBalances.periodDebit} + EXCLUDED.period_debit`,
          periodCredit:
            sql`${accountBalances.periodCredit} + EXCLUDED.period_credit`,
          closingDebit:
            sql`GREATEST(${accountBalances.openingDebit} + ${accountBalances.periodDebit} + EXCLUDED.period_debit - ${accountBalances.openingCredit} - ${accountBalances.periodCredit} - EXCLUDED.period_credit, 0)`,
          closingCredit:
            sql`GREATEST(${accountBalances.openingCredit} + ${accountBalances.periodCredit} + EXCLUDED.period_credit - ${accountBalances.openingDebit} - ${accountBalances.periodDebit} - EXCLUDED.period_debit, 0)`,
          updatedAt: new Date(),
        },
      });

  }


  async getTrialBalanceForPeriod(
    companyId: string,
    periodId: string,
  ) {

    return db
      .select({
        accountId: accountBalances.accountId,
        closingDebit: accountBalances.closingDebit,
        closingCredit: accountBalances.closingCredit,
      })
      .from(accountBalances)
      .where(
        and(
          eq(
            accountBalances.companyId,
            companyId,
          ),
          eq(
            accountBalances.periodId,
            periodId,
          ),
        ),
      );

  }


}
