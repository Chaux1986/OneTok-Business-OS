import { db, invoices, bills, customers, suppliers, products, employees, accounts, quotes, taxReturns, auditLogs, bankAccounts, budgets, budgetLines } from "@onetok/db";
import { eq, and, sql, desc } from "drizzle-orm";
import { addDecimal } from "../../accounting/money.js";

export class DashboardService {
  async executive(companyId: string) {
    const [invoiceAgg] = await db.select({
      total: sql<number>`COALESCE(SUM(COALESCE(${invoices.total}::numeric, 0)), 0)`,
      count: sql<number>`COUNT(*)`,
    }).from(invoices).where(eq(invoices.companyId, companyId));

    const [billAgg] = await db.select({
      total: sql<number>`COALESCE(SUM(COALESCE(${bills.total}::numeric, 0)), 0)`,
      count: sql<number>`COUNT(*)`,
    }).from(bills).where(eq(bills.companyId, companyId));

    const [custCount] = await db.select({ count: sql<number>`COUNT(*)` }).from(customers).where(eq(customers.companyId, companyId));
    const [supCount] = await db.select({ count: sql<number>`COUNT(*)` }).from(suppliers).where(eq(suppliers.companyId, companyId));
    const [prodCount] = await db.select({ count: sql<number>`COUNT(*)` }).from(products).where(eq(products.companyId, companyId));
    const [empCount] = await db.select({ count: sql<number>`COUNT(*)` }).from(employees).where(eq(employees.companyId, companyId));
    const [activeCust] = await db.select({ count: sql<number>`COUNT(*)` }).from(customers).where(and(eq(customers.companyId, companyId), eq(customers.isActive, true)));
    const [bankAgg] = await db.select({
      balance: sql<number>`COALESCE(SUM(COALESCE(${bankAccounts.currentBalance}::numeric, 0)), 0)`,
    }).from(bankAccounts).where(eq(bankAccounts.companyId, companyId));

    const revenue = Number(invoiceAgg.total || 0);
    const expenses = Number(billAgg.total || 0);

    return {
      totalRevenue: revenue, totalExpenses: expenses, netProfit: revenue - expenses,
      invoiceCount: Number(invoiceAgg.count || 0), billCount: Number(billAgg.count || 0),
      customerCount: Number(custCount.count || 0), activeCustomerCount: Number(activeCust.count || 0),
      supplierCount: Number(supCount.count || 0), productCount: Number(prodCount.count || 0),
      employeeCount: Number(empCount.count || 0), cashBalance: Number(bankAgg.balance || 0),
    };
  }

  async financial(companyId: string) {
    const accts = await db.select().from(accounts).where(eq(accounts.companyId, companyId));
    const [invAgg] = await db.select({
      total: sql<number>`COALESCE(SUM(COALESCE(${invoices.total}::numeric, 0)), 0)`,
      paid: sql<number>`COALESCE(SUM(CASE WHEN ${invoices.status} = 'paid' THEN COALESCE(${invoices.total}::numeric, 0) ELSE 0 END), 0)`,
      overdue: sql<number>`COALESCE(SUM(CASE WHEN ${invoices.status} = 'overdue' THEN COALESCE(${invoices.total}::numeric, 0) ELSE 0 END), 0)`,
    }).from(invoices).where(eq(invoices.companyId, companyId));
    const [billAgg] = await db.select({
      total: sql<number>`COALESCE(SUM(COALESCE(${bills.total}::numeric, 0)), 0)`,
      unpaid: sql<number>`COALESCE(SUM(CASE WHEN ${bills.status} != 'paid' THEN COALESCE(${bills.total}::numeric, 0) ELSE 0 END), 0)`,
    }).from(bills).where(eq(bills.companyId, companyId));
    return {
      accounts: accts.map((a) => ({ id: a.id, code: a.code, name: a.name, type: a.type })),
      totalRevenue: Number(invAgg.total || 0), totalPaid: Number(invAgg.paid || 0), totalOverdue: Number(invAgg.overdue || 0),
      totalExpenses: Number(billAgg.total || 0), totalUnpaid: Number(billAgg.unpaid || 0),
    };
  }

  async sales(companyId: string) {
    const invData = await db.select({ id: invoices.id, number: invoices.number, total: invoices.total, status: invoices.status, date: invoices.date, customerId: invoices.customerId })
      .from(invoices).where(eq(invoices.companyId, companyId));
    const [quoteAgg] = await db.select({
      total: sql<number>`COUNT(*)`, converted: sql<number>`SUM(CASE WHEN ${quotes.status} = 'accepted' THEN 1 ELSE 0 END)`,
    }).from(quotes).where(eq(quotes.companyId, companyId));
    const [quoteAmt] = await db.select({
      amount: sql<number>`COALESCE(SUM(COALESCE(${quotes.total}::numeric, 0)), 0)`,
    }).from(quotes).where(eq(quotes.companyId, companyId));
    const custRevenue = await db.select({
      customerId: invoices.customerId,
      revenue: sql<number>`COALESCE(SUM(COALESCE(${invoices.total}::numeric, 0)), 0)`,
    }).from(invoices).where(eq(invoices.companyId, companyId))
      .groupBy(invoices.customerId).orderBy(sql`1 DESC`).limit(10);

    const byStatus = ["draft", "posted", "paid", "overdue", "cancelled"].map((status) => ({
      status, value: Number(invData.filter((i) => i.status === status).reduce((s, i) => addDecimal(s, String(i.total || 0)), "0")),
    })).filter((s) => s.value > 0);

    return {
      invoiceCount: invData.length, totalRevenue: Number(invData.reduce((s, i) => addDecimal(s, String(i.total || 0)), "0")),
      quoteCount: Number(quoteAgg.total || 0), totalQuoteAmount: Number(quoteAmt.amount || 0),
      quoteConversionRate: Number(quoteAgg.total || 0) > 0 ? Math.round((Number(quoteAgg.converted || 0) / Number(quoteAgg.total || 0)) * 100) : 0,
      revenueByStatus: byStatus, customerRevenue: custRevenue.map((c) => ({ customerId: c.customerId, revenue: Number(c.revenue || 0) })),
    };
  }

  async expense(companyId: string) {
    const billData = await db.select({ id: bills.id, total: bills.total, status: bills.status, date: bills.date })
      .from(bills).where(eq(bills.companyId, companyId));
    const expAccts = await db.select({ id: accounts.id, code: accounts.code, name: accounts.name })
      .from(accounts).where(and(eq(accounts.companyId, companyId), eq(accounts.type, "expense")));
    return {
      totalExpenses: Number(billData.reduce((s, b) => addDecimal(s, String(b.total || 0)), "0")),
      billCount: billData.length, unpaidExpenses: Number(billData.filter((b) => b.status !== "paid").reduce((s, b) => addDecimal(s, String(b.total || 0)), "0")),
      expenseAccounts: expAccts,
    };
  }

  async cashFlow(companyId: string) {
    const [revAgg] = await db.select({ total: sql<number>`COALESCE(SUM(COALESCE(${invoices.total}::numeric, 0)), 0)` })
      .from(invoices).where(eq(invoices.companyId, companyId));
    const [expAgg] = await db.select({ total: sql<number>`COALESCE(SUM(COALESCE(${bills.total}::numeric, 0)), 0)` })
      .from(bills).where(eq(bills.companyId, companyId));
    const [bankAgg] = await db.select({ balance: sql<number>`COALESCE(SUM(COALESCE(${bankAccounts.currentBalance}::numeric, 0)), 0)` })
      .from(bankAccounts).where(eq(bankAccounts.companyId, companyId));
    const totalIn = Number(revAgg.total || 0);
    const totalOut = Number(expAgg.total || 0);
    return { totalInflow: totalIn, totalOutflow: totalOut, netCashFlow: totalIn - totalOut, bankBalance: Number(bankAgg.balance || 0) };
  }

  async compliance(companyId: string) {
    const [taxAgg] = await db.select({
      total: sql<number>`COUNT(*)`, filed: sql<number>`SUM(CASE WHEN ${taxReturns.status} = 'filed' THEN 1 ELSE 0 END)`,
      due: sql<number>`SUM(CASE WHEN ${taxReturns.status} = 'due' THEN 1 ELSE 0 END)`, overdue: sql<number>`SUM(CASE WHEN ${taxReturns.status} = 'overdue' THEN 1 ELSE 0 END)`,
    }).from(taxReturns).where(eq(taxReturns.companyId, companyId));
    const [audAgg] = await db.select({
      total: sql<number>`COUNT(*)`, lastWeek: sql<number>`COUNT(*) FILTER (WHERE ${auditLogs.createdAt} >= NOW() - INTERVAL '7 days')`,
    }).from(auditLogs).where(eq(auditLogs.companyId, companyId));
    const recent = await db.select({ id: auditLogs.id, action: auditLogs.action, createdAt: auditLogs.createdAt })
      .from(auditLogs).where(eq(auditLogs.companyId, companyId)).orderBy(desc(auditLogs.createdAt)).limit(20);
    return {
      totalTaxReturns: Number(taxAgg.total || 0), filedTaxReturns: Number(taxAgg.filed || 0),
      dueTaxReturns: Number(taxAgg.due || 0), overdueTaxReturns: Number(taxAgg.overdue || 0),
      auditTotal: Number(audAgg.total || 0), auditLastWeek: Number(audAgg.lastWeek || 0), recentActivity: recent,
    };
  }

  async kpi(companyId: string) {
    const [invAgg] = await db.select({ total: sql<number>`COALESCE(SUM(COALESCE(${invoices.total}::numeric, 0)), 0)`, count: sql<number>`COUNT(*)` })
      .from(invoices).where(eq(invoices.companyId, companyId));
    const [billAgg] = await db.select({ total: sql<number>`COALESCE(SUM(COALESCE(${bills.total}::numeric, 0)), 0)`, count: sql<number>`COUNT(*)` })
      .from(bills).where(eq(bills.companyId, companyId));
    const [custCount] = await db.select({ count: sql<number>`COUNT(*)` }).from(customers).where(eq(customers.companyId, companyId));
    const [supCount] = await db.select({ count: sql<number>`COUNT(*)` }).from(suppliers).where(eq(suppliers.companyId, companyId));
    const [prodCount] = await db.select({ count: sql<number>`COUNT(*)` }).from(products).where(eq(products.companyId, companyId));
    const [empCount] = await db.select({ count: sql<number>`COUNT(*)` }).from(employees).where(eq(employees.companyId, companyId));
    const [paidInv] = await db.select({ total: sql<number>`COALESCE(SUM(COALESCE(${invoices.total}::numeric, 0)), 0)` })
      .from(invoices).where(and(eq(invoices.companyId, companyId), eq(invoices.status, "paid")));
    const revenue = Number(invAgg.total || 0);
    const expenses = Number(billAgg.total || 0);
    const profitMargin = revenue > 0 ? ((revenue - expenses) / revenue) * 100 : 0;
    return {
      revenue, expenses, profit: revenue - expenses, profitMargin: Math.round(profitMargin * 100) / 100,
      invoiceCount: Number(invAgg.count || 0), billCount: Number(billAgg.count || 0),
      postedRevenue: Number(paidInv.total || 0), customerCount: Number(custCount.count || 0),
      supplierCount: Number(supCount.count || 0), productCount: Number(prodCount.count || 0),
      employeeCount: Number(empCount.count || 0),
    };
  }

  async healthScore(companyId: string) {
    const k = await this.kpi(companyId);
    const [bankAgg] = await db.select({ balance: sql<number>`COALESCE(SUM(COALESCE(${bankAccounts.currentBalance}::numeric, 0)), 0)` })
      .from(bankAccounts).where(eq(bankAccounts.companyId, companyId));
    const cash = Number(bankAgg.balance || 0);
    const profitabilityScore = Math.min(100, Math.max(0, (k.profitMargin + 50) * 1.5));
    const liquidityScore = Math.min(100, Math.max(0, cash > 0 ? Math.min(cash / (k.expenses || 1) * 100, 100) : 10));
    const efficiencyScore = Math.min(100, Math.max(0, k.revenue > 0 ? (1 - k.expenses / k.revenue) * 100 : 50));
    const growthScore = k.customerCount > 0 ? Math.min(100, k.customerCount * 5) : 10;
    return {
      overallScore: Math.round((profitabilityScore + liquidityScore + efficiencyScore + growthScore) / 4),
      profitabilityScore: Math.round(profitabilityScore), liquidityScore: Math.round(liquidityScore),
      efficiencyScore: Math.round(efficiencyScore), growthScore: Math.round(growthScore),
      profitMargin: k.profitMargin, cashBalance: cash, customerCount: k.customerCount,
      totalRevenue: k.revenue, totalExpenses: k.expenses,
    };
  }

  async insights(companyId: string) {
    const f = await this.financial(companyId);
    const s = await this.sales(companyId);
    const anomalies: { type: string; severity: string; message: string }[] = [];
    if (f.totalOverdue > f.totalRevenue * 0.2) anomalies.push({ type: "overdue", severity: "high", message: "Overdue invoices exceed 20% of total revenue" });
    if (f.totalUnpaid > f.totalExpenses * 0.3) anomalies.push({ type: "unpaid_bills", severity: "medium", message: "Unpaid bills exceed 30% of total expenses" });
    if (s.quoteConversionRate < 30) anomalies.push({ type: "conversion", severity: "medium", message: `Quote conversion rate is low at ${s.quoteConversionRate}%` });
    const topExpenseAccts = f.accounts.filter((a) => a.type === "expense").slice(0, 5);
    const pm = f.totalRevenue > 0 ? Math.round(((f.totalRevenue - f.totalExpenses) / f.totalRevenue) * 10000) / 100 : 0;
    return {
      anomalies, topExpenseAccounts: topExpenseAccts, totalRevenue: f.totalRevenue, totalExpenses: f.totalExpenses, profitMargin: pm,
      recommendation: f.totalRevenue > f.totalExpenses
        ? "Business is profitable. Consider reinvesting in growth initiatives."
        : "Expenses exceed revenue. Review cost structure and pricing strategy.",
    };
  }
}
