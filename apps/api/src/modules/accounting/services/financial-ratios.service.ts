import type { AccountBalanceRepository } from "../repositories/account-balance.repository.js";
import type { AccountRepository } from "../repositories/account.repository.js";
import type { AccountingPeriodRepository } from "../repositories/accounting-period.repository.js";
import { addDecimal, subDecimal, absDecimal } from "../money.js";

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

    let totalAssets = "0", totalLiabilities = "0", totalEquity = "0";
    let currentAssets = "0", currentLiabilities = "0";
    let totalRevenue = "0", totalExpenses = "0", netIncome = "0";
    let cashAndEquivalents = "0";

    for (const b of balances) {
      const account = accountMap.get(b.accountId);
      if (!account?.isActive) continue;
      const amount = subDecimal(b.closingDebit, b.closingCredit);

      if (account.type === "asset") {
        totalAssets = addDecimal(totalAssets, amount);
        if (account.subType === "current" || account.subType === "cash") currentAssets = addDecimal(currentAssets, amount);
        if (account.subType === "cash" || account.subType === "bank") cashAndEquivalents = addDecimal(cashAndEquivalents, absDecimal(amount));
      } else if (account.type === "liability") {
        totalLiabilities = addDecimal(totalLiabilities, absDecimal(amount));
        if (account.subType === "current") currentLiabilities = addDecimal(currentLiabilities, absDecimal(amount));
      } else if (account.type === "equity") {
        totalEquity = addDecimal(totalEquity, amount);
      }

      if (account.type === "income") totalRevenue = addDecimal(totalRevenue, absDecimal(amount));
      if (account.type === "expense" || account.type === "cogs") totalExpenses = addDecimal(totalExpenses, absDecimal(amount));
    }

    netIncome = subDecimal(totalRevenue, totalExpenses);

    const ta = Number(totalAssets), tl = Number(totalLiabilities), te = Number(totalEquity);
    const ca = Number(currentAssets), cl = Number(currentLiabilities);
    const rev = Number(totalRevenue), ni = Number(netIncome);
    const cash = Number(cashAndEquivalents);

    const currentRatio = cl > 0 ? ca / cl : 0;
    const quickRatio = cl > 0 ? (ca - 0) / cl : 0;
    const debtToEquity = te !== 0 ? tl / Math.abs(te) : 0;
    const returnOnEquity = te !== 0 ? (ni / Math.abs(te)) * 100 : 0;
    const returnOnAssets = ta !== 0 ? (ni / Math.abs(ta)) * 100 : 0;
    const profitMargin = rev > 0 ? (ni / rev) * 100 : 0;
    const assetTurnover = ta > 0 ? rev / Math.abs(ta) : 0;
    const cashRatio = cl > 0 ? cash / cl : 0;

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
        netIncome: ni,
        totalRevenue: rev,
      },
    };
  }
}
