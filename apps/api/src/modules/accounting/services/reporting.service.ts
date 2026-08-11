import type { JournalEntryRepository } from "../repositories/journal-entry.repository.js";
import type { AccountBalanceRepository } from "../repositories/account-balance.repository.js";
import type { AccountRepository } from "../repositories/account.repository.js";
import type { AccountingPeriodRepository } from "../repositories/accounting-period.repository.js";
import type { InvoiceRepository } from "../../sales/repositories/invoice.repository.js";
import type { BillRepository } from "../../purchasing/repositories/bill.repository.js";
import type { ReceiptRepository } from "../../sales/repositories/receipt.repository.js";
import type { CustomerRepository } from "../../sales/repositories/customer.repository.js";
import type { SupplierRepository } from "../../purchasing/repositories/supplier.repository.js";
import type { SupplierPaymentRepository } from "../../purchasing/repositories/supplier-payment.repository.js";
import type { BudgetRepository, BudgetLineRepository } from "../repositories/budget.repository.js";

export class ReportingService {
  constructor(
    private readonly journalRepo: JournalEntryRepository,
    private readonly balanceRepo: AccountBalanceRepository,
    private readonly accountRepo: AccountRepository,
    private readonly periodRepo: AccountingPeriodRepository,
    private readonly invoiceRepo: InvoiceRepository,
    private readonly billRepo: BillRepository,
    private readonly receiptRepo: ReceiptRepository,
    private readonly customerRepo: CustomerRepository,
    private readonly supplierRepo: SupplierRepository,
    private readonly supplierPaymentRepo: SupplierPaymentRepository,
    private readonly budgetRepo: BudgetRepository,
    private readonly budgetLineRepo: BudgetLineRepository,
  ) {}

  async trialBalance(companyId: string, periodId?: string) {
    periodId = await this.resolvePeriodId(companyId, periodId);
    if (!periodId) return { lines: [], totalDebit: "0", totalCredit: "0", isBalanced: true };
    const balances = await this.balanceRepo.findByCompanyIdAndPeriod(companyId, periodId);
    const accounts = await this.accountRepo.findByCompanyId(companyId);
    const accountMap = new Map(accounts.map((a) => [a.id, a]));

    let totalDebit = 0;
    let totalCredit = 0;

    const lines = balances
      .filter((b) => accountMap.get(b.accountId)?.isActive)
      .map((b) => {
        const account = accountMap.get(b.accountId)!;
        const debit = Number(b.closingDebit) || 0;
        const credit = Number(b.closingCredit) || 0;
        totalDebit += debit;
        totalCredit += credit;
        return { accountId: b.accountId, accountCode: account.code, accountName: account.name, accountType: account.type, debit: String(debit), credit: String(credit) };
      })
      .sort((a, b) => a.accountCode.localeCompare(b.accountCode));

    return { lines, totalDebit: String(totalDebit), totalCredit: String(totalCredit), isBalanced: Math.abs(totalDebit - totalCredit) < 0.0001 };
  }

  async balanceSheet(companyId: string, periodId?: string) {
    periodId = await this.resolvePeriodId(companyId, periodId);
    if (!periodId) {
      return {
        assets: [], liabilities: [], equity: [],
        totalAssets: 0, totalLiabilities: 0, totalEquity: 0,
      };
    }
    const balances = await this.balanceRepo.findByCompanyIdAndPeriod(companyId, periodId);
    const accounts = await this.accountRepo.findByCompanyId(companyId);
    const accountMap = new Map(accounts.map((a) => [a.id, a]));

    const sections: Record<string, { code: string; name: string; amount: number }[]> = { asset: [], liability: [], equity: [] };
    const totals: Record<string, number> = { asset: 0, liability: 0, equity: 0 };

    for (const b of balances) {
      const account = accountMap.get(b.accountId);
      if (!account?.isActive) continue;
      const amount = Number(b.closingDebit) - Number(b.closingCredit);
      const type = account.type === "asset" ? "asset" : account.type === "liability" ? "liability" : "equity";
      sections[type].push({ code: account.code, name: account.name, amount });
      totals[type] += amount;
    }

    return {
      assets: sections.asset.sort((a, b) => a.code.localeCompare(b.code)),
      liabilities: sections.liability.sort((a, b) => a.code.localeCompare(b.code)),
      equity: sections.equity.sort((a, b) => a.code.localeCompare(b.code)),
      totalAssets: totals.asset, totalLiabilities: Math.abs(totals.liability), totalEquity: totals.equity,
    };
  }

  async profitAndLoss(companyId: string, fromDate?: string, toDate?: string) {
    const movements = await this.journalRepo.getTotalDebitAndCreditForDateRange(companyId, fromDate || "1970-01-01", toDate ?? new Date().toISOString().slice(0, 10));
    const accounts = await this.accountRepo.findByCompanyId(companyId);
    const accountMap = new Map(accounts.map((a) => [a.id, a]));

    const groups: Record<string, { code: string; name: string; amount: number }[]> = { income: [], cogs: [], expense: [], other_income: [], other_expense: [] };
    const totals: Record<string, number> = { income: 0, cogs: 0, expense: 0, other_income: 0, other_expense: 0 };

    for (const m of movements) {
      const account = accountMap.get(m.accountId);
      if (!account?.isActive) continue;
      const amount = Number(m.totalCredit) - Number(m.totalDebit);
      const type = account.type as string;
      if (!groups[type]) continue;
      groups[type].push({ code: account.code, name: account.name, amount: type === "expense" || type === "cogs" || type === "other_expense" ? Math.abs(amount) : amount });
      totals[type] += type === "expense" || type === "cogs" || type === "other_expense" ? Math.abs(amount) : amount;
    }

    const grossProfit = totals.income - totals.cogs;
    const netProfit = grossProfit + totals.other_income - totals.other_expense - totals.expense;

    return {
      income: groups.income.sort((a, b) => a.code.localeCompare(b.code)),
      costOfGoodsSold: groups.cogs.sort((a, b) => a.code.localeCompare(b.code)),
      expenses: groups.expense.sort((a, b) => a.code.localeCompare(b.code)),
      otherIncome: groups.other_income.sort((a, b) => a.code.localeCompare(b.code)),
      otherExpenses: groups.other_expense.sort((a, b) => a.code.localeCompare(b.code)),
      totalIncome: totals.income, totalCOGS: totals.cogs, grossProfit,
      totalExpenses: totals.expense, totalOtherIncome: totals.other_income, totalOtherExpenses: totals.other_expense, netProfit,
    };
  }

  async agedReceivables(companyId: string, asOfDate: string) {
    const customers = await this.customerRepo.findByCompanyId(companyId);
    const invoices = await this.invoiceRepo.findOutstandingByCompanyId(companyId);
    const customerMap = new Map(customers.map((c) => [c.id, c]));
    const now = asOfDate ? new Date(asOfDate) : new Date();

    const bucketLabels = ["current", "1-30", "31-60", "61-90", "over_90"];
    const buckets: Record<string, { customerId: string; customerName: string; customerCode: string; total: number }[]> = { current: [], "1-30": [], "31-60": [], "61-90": [], over_90: [] };
    const bucketTotals: Record<string, number> = { current: 0, "1-30": 0, "31-60": 0, "61-90": 0, over_90: 0 };
    let grandTotal = 0;

    for (const inv of invoices) {
      const customer = customerMap.get(inv.customerId);
      const outstanding = Number(inv.total) - Number(inv.amountPaid);
      if (outstanding <= 0) continue;
      const dueDate = new Date(inv.dueDate);
      const daysOverdue = Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
      const bucket = daysOverdue <= 0 ? "current" : daysOverdue <= 30 ? "1-30" : daysOverdue <= 60 ? "31-60" : daysOverdue <= 90 ? "61-90" : "over_90";

      buckets[bucket].push({
        customerId: inv.customerId, customerName: customer?.name || "Unknown", customerCode: customer?.code || "",
        total: outstanding,
      });
      bucketTotals[bucket] += outstanding;
      grandTotal += outstanding;
    }

    return { buckets, bucketTotals, grandTotal };
  }

  async agedPayables(companyId: string, asOfDate: string) {
    const suppliers = await this.supplierRepo.findByCompanyId(companyId);
    const bills = await this.billRepo.findOutstandingByCompanyId(companyId);
    const supplierMap = new Map(suppliers.map((s) => [s.id, s]));
    const now = asOfDate ? new Date(asOfDate) : new Date();

    const bucketLabels = ["current", "1-30", "31-60", "61-90", "over_90"];
    const buckets: Record<string, { supplierId: string; supplierName: string; supplierCode: string; total: number }[]> = { current: [], "1-30": [], "31-60": [], "61-90": [], over_90: [] };
    const bucketTotals: Record<string, number> = { current: 0, "1-30": 0, "31-60": 0, "61-90": 0, over_90: 0 };
    let grandTotal = 0;

    for (const bill of bills) {
      const supplier = supplierMap.get(bill.supplierId);
      const outstanding = Number(bill.total) - Number(bill.amountPaid);
      if (outstanding <= 0) continue;
      const dueDate = new Date(bill.dueDate);
      const daysOverdue = Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
      const bucket = daysOverdue <= 0 ? "current" : daysOverdue <= 30 ? "1-30" : daysOverdue <= 60 ? "31-60" : daysOverdue <= 90 ? "61-90" : "over_90";

      buckets[bucket].push({
        supplierId: bill.supplierId, supplierName: supplier?.name || "Unknown", supplierCode: supplier?.code || "",
        total: outstanding,
      });
      bucketTotals[bucket] += outstanding;
      grandTotal += outstanding;
    }

    return { buckets, bucketTotals, grandTotal };
  }

  async customerStatement(customerId: string, companyId: string) {
    const customer = await this.customerRepo.findById(customerId);
    if (!customer || customer.companyId !== companyId) return null;

    const invoices = await this.invoiceRepo.findByCustomerId(customerId, companyId);
    const receipts = await this.receiptRepo.findByCustomerId(customerId, companyId);

    const transactions: { date: string; type: string; number: string; description: string; amount: number; balance: number }[] = [];
    let balance = 0;

    for (const inv of invoices) {
      balance += Number(inv.total);
      transactions.push({ date: inv.date, type: "Invoice", number: inv.number, description: inv.description || "", amount: Number(inv.total), balance });
    }

    for (const rcp of receipts) {
      balance -= Number(rcp.amount);
      transactions.push({ date: rcp.date, type: "Payment", number: rcp.number, description: rcp.notes || "", amount: -Number(rcp.amount), balance });
    }

    transactions.sort((a, b) => a.date.localeCompare(b.date) || a.type.localeCompare(b.type));

    return { customer, transactions, outstandingBalance: balance };
  }

  async supplierStatement(supplierId: string, companyId: string) {
    const supplier = await this.supplierRepo.findById(supplierId);
    if (!supplier || supplier.companyId !== companyId) return null;

    const bills = await this.billRepo.findBySupplierId(supplierId, companyId);
    const payments = await this.supplierPaymentRepo.findBySupplierId(supplierId, companyId);

    const transactions: { date: string; type: string; number: string; description: string; amount: number; balance: number }[] = [];
    let balance = 0;

    for (const bill of bills) {
      balance += Number(bill.total);
      transactions.push({ date: bill.date, type: "Bill", number: bill.number, description: bill.description || "", amount: Number(bill.total), balance });
    }

    for (const pmt of payments) {
      balance -= Number(pmt.amount);
      transactions.push({ date: pmt.date, type: "Payment", number: pmt.number, description: pmt.notes || "", amount: -Number(pmt.amount), balance });
    }

    transactions.sort((a, b) => a.date.localeCompare(b.date) || a.type.localeCompare(b.type));

    return { supplier, transactions, outstandingBalance: balance };
  }

  async budgetVsActual(companyId: string, budgetId: string, periodId: string) {
    const budget = await this.budgetRepo.findById(budgetId);
    if (!budget || budget.companyId !== companyId) return null;

    const lines = await this.budgetLineRepo.findByBudgetId(budgetId);
    const balances = await this.balanceRepo.findByCompanyIdAndPeriod(companyId, periodId);
    const accounts = await this.accountRepo.findByCompanyId(companyId);
    const accountMap = new Map(accounts.map((a) => [a.id, a]));
    const balanceMap = new Map(balances.map((b) => [b.accountId, b]));

    const bucketLabels = ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"];
    const monthlyData = bucketLabels.map((month) => {
      const budgetLines = lines.filter((l) => l.month === month).reduce((sum, l) => sum + Number(l.amount), 0);
      return { month, budget: budgetLines, actual: 0, variance: -budgetLines };
    });

    // Calculate actuals for each account from period balances
    for (const [accountId, balance] of balanceMap) {
      const account = accountMap.get(accountId);
      if (!account?.isActive) continue;
      const amount = Number(balance.closingDebit) - Number(balance.closingCredit);
      const absAmount = Math.abs(amount);
      // Distribute annual actual evenly across months for simplicity
      for (const md of monthlyData) {
        md.actual += absAmount / 12;
      }
    }

    for (const md of monthlyData) {
      md.variance = md.budget - md.actual;
    }

    const totalBudget = monthlyData.reduce((s, m) => s + m.budget, 0);
    const totalActual = monthlyData.reduce((s, m) => s + m.actual, 0);

    return { budget: { ...budget }, lines, monthly: monthlyData, totalBudget, totalActual, totalVariance: totalBudget - totalActual };
  }

  async cashFlow(companyId: string, fromDate?: string, toDate?: string) {
    const movements = await this.journalRepo.getTotalDebitAndCreditForDateRange(companyId, fromDate || "1970-01-01", toDate ?? new Date().toISOString().slice(0, 10));
    const accounts = await this.accountRepo.findByCompanyId(companyId);
    const accountMap = new Map(accounts.map((a) => [a.id, a]));

    const sections: Record<string, { accountCode: string; accountName: string; amount: number }[]> = {
      operating: [], investing: [], financing: [],
    };
    const sectionTotals: Record<string, number> = { operating: 0, investing: 0, financing: 0 };

    // Heuristic: classify accounts by type into cash flow categories
    for (const m of movements) {
      const account = accountMap.get(m.accountId);
      if (!account?.isActive) continue;
      const netMovement = Number(m.totalDebit) - Number(m.totalCredit);

      let section: string;
      if (["income", "expense", "cogs", "other_income", "other_expense"].includes(account.type)) {
        section = "operating";
      } else if (account.type === "asset" && (account.subType === "fixed" || account.subType === "intangible")) {
        section = "investing";
      } else if (account.type === "liability" || account.type === "equity") {
        section = "financing";
      } else {
        section = "operating";
      }

      if (netMovement !== 0) {
        sections[section].push({ accountCode: account.code, accountName: account.name, amount: netMovement });
        sectionTotals[section] += netMovement;
      }
    }

    const netCashFlow = sectionTotals.operating + sectionTotals.investing + sectionTotals.financing;

    return {
      operating: sections.operating.sort((a, b) => a.accountCode.localeCompare(b.accountCode)),
      investing: sections.investing.sort((a, b) => a.accountCode.localeCompare(b.accountCode)),
      financing: sections.financing.sort((a, b) => a.accountCode.localeCompare(b.accountCode)),
      totalOperating: sectionTotals.operating,
      totalInvesting: sectionTotals.investing,
      totalFinancing: sectionTotals.financing,
      netCashFlow,
    };
  }

  private async resolvePeriodId(companyId: string, periodId?: string) {
    if (periodId) return periodId;
    const periods = await this.periodRepo.findByCompanyId(companyId);
    return periods[periods.length - 1]?.id || "";
  }
}
