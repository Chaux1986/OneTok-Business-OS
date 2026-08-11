import type { AccountBalanceRepository } from "../repositories/account-balance.repository.js";
import type { AccountRepository } from "../repositories/account.repository.js";
import type { AccountingPeriodRepository } from "../repositories/accounting-period.repository.js";

export class FinancialRatiosService {
  constructor(
    private readonly balanceRepo: AccountBalanceRepository,
    private readonly accountRepo: AccountRepository,
    private readonly periodRepo: AccountingPeriodRepository,
  ) {}

  async calculate(companyId: string, periodId?: string) {
    if (!periodId) {
      const periods = await this.periodRepo.findByCompanyId(companyId);
      periodId = periods[periods.length - 1]?.id || "";
    }
    if (!periodId) {
      return {
        liquidity: { currentRatio: 0, quickRatio: 0, cashRatio: 0 },
        solvency: { debtToEquity: 0, returnOnEquity: 0 },
        profitability: { returnOnAssets: 0, profitMargin: 0, assetTurnover: 0, netIncome: 0, totalRevenue: 0 },
      };
    }
    const balances = await this.balanceRepo.findByCompanyIdAndPeriod(companyId, periodId);
    const accounts = await this.accountRepo.findByCompanyId(companyId);
    const accountMap = new Map(accounts.map((a) => [a.id, a]));

    let totalAssets = 0, totalLiabilities = 0, totalEquity = 0;
    let currentAssets = 0, currentLiabilities = 0;
    let totalRevenue = 0, totalExpenses = 0, netIncome = 0;
    let cashAndEquivalents = 0;

    for (const b of balances) {
      const account = accountMap.get(b.accountId);
      if (!account?.isActive) continue;
      const amount = Number(b.closingDebit) - Number(b.closingCredit);

      if (account.type === "asset") {
        totalAssets += amount;
        if (account.subType === "current" || account.subType === "cash") currentAssets += amount;
        if (account.subType === "cash" || account.subType === "bank") cashAndEquivalents += Math.abs(amount);
      } else if (account.type === "liability") {
        totalLiabilities += Math.abs(amount);
        if (account.subType === "current") currentLiabilities += Math.abs(amount);
      } else if (account.type === "equity") {
        totalEquity += amount;
      }

      if (account.type === "income") totalRevenue += Math.abs(amount);
      if (account.type === "expense" || account.type === "cogs") totalExpenses += Math.abs(amount);
    }

    netIncome = totalRevenue - totalExpenses;

    const currentRatio = currentLiabilities > 0 ? currentAssets / currentLiabilities : 0;
    const quickRatio = currentLiabilities > 0 ? (currentAssets - 0) / currentLiabilities : 0;
    const debtToEquity = totalEquity !== 0 ? totalLiabilities / Math.abs(totalEquity) : 0;
    const returnOnEquity = totalEquity !== 0 ? (netIncome / Math.abs(totalEquity)) * 100 : 0;
    const returnOnAssets = totalAssets !== 0 ? (netIncome / Math.abs(totalAssets)) * 100 : 0;
    const profitMargin = totalRevenue > 0 ? (netIncome / totalRevenue) * 100 : 0;
    const assetTurnover = totalAssets > 0 ? totalRevenue / Math.abs(totalAssets) : 0;
    const cashRatio = currentLiabilities > 0 ? cashAndEquivalents / currentLiabilities : 0;

    return {
      liquidity: {
        currentRatio: Math.round(currentRatio * 100) / 100,
        quickRatio: Math.round(quickRatio * 100) / 100,
        cashRatio: Math.round(cashRatio * 100) / 100,
      },
      solvency: {
        debtToEquity: Math.round(debtToEquity * 100) / 100,
        returnOnEquity: Math.round(returnOnEquity * 100) / 100,
      },
      profitability: {
        returnOnAssets: Math.round(returnOnAssets * 100) / 100,
        profitMargin: Math.round(profitMargin * 100) / 100,
        assetTurnover: Math.round(assetTurnover * 100) / 100,
        netIncome,
        totalRevenue,
      },
    };
  }
}
