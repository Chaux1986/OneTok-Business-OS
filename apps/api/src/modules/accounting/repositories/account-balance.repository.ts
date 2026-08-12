import {
  db,
  accountBalances,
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

    return client
      .insert(accountBalances)
      .values({
        companyId,
        accountId,
        periodId,
        openingDebit: "0",
        openingCredit: "0",
        periodDebit: debitDelta,
        periodCredit: creditDelta,
        closingDebit: sql`GREATEST(${debitDelta} - ${creditDelta}, 0)`,
        closingCredit: sql`GREATEST(${creditDelta} - ${debitDelta}, 0)`,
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
