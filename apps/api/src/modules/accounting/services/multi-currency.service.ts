import { db, exchangeRates } from "@onetok/db";
import { eq, and } from "drizzle-orm";
import type { JournalEntryRepository } from "../repositories/journal-entry.repository.js";

export class MultiCurrencyService {
  constructor(
    private readonly journalRepo: JournalEntryRepository,
  ) {}

  async convert(companyId: string, amount: number, fromCurrency: string, toCurrency: string) {
    if (fromCurrency === toCurrency) return amount;
    const [rate] = await db.select().from(exchangeRates).where(
      and(eq(exchangeRates.companyId, companyId), eq(exchangeRates.fromCurrency, fromCurrency), eq(exchangeRates.toCurrency, toCurrency), eq(exchangeRates.isActive, true)),
    ).limit(1);
    if (!rate) throw new Error(`Exchange rate not found for ${fromCurrency} → ${toCurrency}`);
    return amount * Number(rate.rate);
  }

  async getBalancesInReportingCurrency(companyId: string, periodId?: string, reportingCurrency: string = "PGK") {
    const { accountBalances, accounts } = await import("@onetok/db");
    if (!periodId) return [];
    const data = await db.select({
      accountId: accountBalances.accountId,
      code: accounts.code,
      name: accounts.name,
      type: accounts.type,
      currency: accounts.currency,
      closingDebit: accountBalances.closingDebit,
      closingCredit: accountBalances.closingCredit,
    }).from(accountBalances)
      .innerJoin(accounts, eq(accountBalances.accountId, accounts.id))
      .where(and(eq(accountBalances.companyId, companyId), eq(accountBalances.periodId, periodId)));

    const results = [];
    for (const row of data) {
      let debit = Number(row.closingDebit);
      let credit = Number(row.closingCredit);
      const currency = row.currency || "PGK";
      if (currency !== reportingCurrency) {
        debit = await this.convert(companyId, debit, currency, reportingCurrency);
        credit = await this.convert(companyId, credit, currency, reportingCurrency);
      }
      results.push({ ...row, convertedDebit: debit, convertedCredit: credit });
    }
    return results;
  }

  async calculateFxGainLoss(companyId: string, periodId?: string, reportingCurrency: string = "PGK") {
    const results = await this.getBalancesInReportingCurrency(companyId, periodId, reportingCurrency);
    let totalGainLoss = 0;
    for (const row of results) {
      if ((row.currency || "PGK") !== reportingCurrency) {
        const originalBalance = Number(row.closingDebit) - Number(row.closingCredit);
        const convertedBalance = row.convertedDebit - row.convertedCredit;
        totalGainLoss += convertedBalance - originalBalance;
      }
    }
    return { totalUnrealizedGainLoss: totalGainLoss, lineItems: results.filter((r) => (r.currency || "PGK") !== reportingCurrency) };
  }
}
