import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, EmptyState } from "../components/index.js";

interface MonthlyData {
  month: string;
  budget: number;
  actual: number;
  variance: number;
}

interface BudgetVsActualData {
  budget: { id: string; name: string; fiscalYear: string };
  monthly: MonthlyData[];
  totalBudget: number;
  totalActual: number;
  totalVariance: number;
}

interface Budget {
  id: string;
  name: string;
  fiscalYear: string;
}

interface Period {
  id: string;
  name: string;
}

const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function fmt(n: number) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2 });
}

export function BudgetVsActualPage() {
  const [budgetId, setBudgetId] = useState("");
  const [periodId, setPeriodId] = useState("");

  const { data: budgets = [] } = useQuery({
    queryKey: ["budgets"],
    queryFn: async () => {
      const { data } = await api.get("/budgets");
      return data.data as Budget[];
    },
  });

  const { data: periods = [] } = useQuery({
    queryKey: ["periods"],
    queryFn: async () => {
      const { data } = await api.get("/periods");
      return data.data as Period[];
    },
  });

  const { data, isLoading } = useQuery({
    queryKey: ["budget-vs-actual", budgetId, periodId],
    queryFn: async () => {
      const { data } = await api.get(`/reports/budget-vs-actual?budgetId=${budgetId}&periodId=${periodId}`);
      return data.data as BudgetVsActualData;
    },
    enabled: !!budgetId && !!periodId,
  });

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="Budget vs Actual" subtitle="Compare budgeted amounts to actual performance" />

      <div className="flex items-center gap-4">
        <div>
          <label className="block text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Budget</label>
          <select value={budgetId} onChange={(e) => setBudgetId(e.target.value)} className="input">
            <option value="">Select budget...</option>
            {budgets.map((b) => <option key={b.id} value={b.id}>{b.name} ({b.fiscalYear})</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Period</label>
          <select value={periodId} onChange={(e) => setPeriodId(e.target.value)} className="input">
            <option value="">Select period...</option>
            {periods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      </div>

      {!budgetId || !periodId ? (
        <EmptyState title="Select a budget and period" description="Choose a budget and period from the dropdowns above to compare" />
      ) : isLoading ? (
        <div className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</div>
      ) : data ? (
        <div className="space-y-4">
          <div className="card">
            <div className="px-6 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
              <h3 className="text-base font-semibold" style={{ color: "var(--color-text)" }}>{data.budget.name} — {data.budget.fiscalYear}</h3>
            </div>
            <table className="w-full">
              <thead>
                <tr className="border-b" style={{ borderColor: "var(--color-border)" }}>
                  <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Month</th>
                  <th className="text-right px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Budget</th>
                  <th className="text-right px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Actual</th>
                  <th className="text-right px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Variance</th>
                </tr>
              </thead>
              <tbody>
                {data.monthly.map((m) => (
                  <tr key={m.month} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                    <td className="px-6 py-3 text-sm font-medium" style={{ color: "var(--color-text)" }}>{monthNames[parseInt(m.month) - 1]}</td>
                    <td className="px-6 py-3 text-sm font-mono text-right" style={{ color: "var(--color-text)" }}>{fmt(m.budget)}</td>
                    <td className="px-6 py-3 text-sm font-mono text-right" style={{ color: "var(--color-text)" }}>{fmt(m.actual)}</td>
                    <td className={`px-6 py-3 text-sm font-mono text-right ${m.variance >= 0 ? "text-green-600" : "text-red-600"}`}>
                      {m.variance >= 0 ? fmt(m.variance) : `(${fmt(Math.abs(m.variance))})`}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 font-bold" style={{ borderColor: "var(--color-border)" }}>
                  <td className="px-6 py-3 text-sm">Total</td>
                  <td className="px-6 py-3 text-sm font-mono text-right">{fmt(data.totalBudget)}</td>
                  <td className="px-6 py-3 text-sm font-mono text-right">{fmt(data.totalActual)}</td>
                  <td className={`px-6 py-3 text-sm font-mono text-right ${data.totalVariance >= 0 ? "text-green-600" : "text-red-600"}`}>
                    {data.totalVariance >= 0 ? fmt(data.totalVariance) : `(${fmt(Math.abs(data.totalVariance))})`}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      ) : (
        <EmptyState title="No data found" />
      )}
    </div>
  );
}
