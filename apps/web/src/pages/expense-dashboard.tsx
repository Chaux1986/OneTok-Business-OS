import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2 } from "../components/index.js";

interface ExpenseData {
  totalExpenses: number;
  billCount: number;
  unpaidExpenses: number;
  expenseAccounts: { id: string; code: string; name: string }[];
}

function fmt(n: number) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2 });
}

export function ExpenseDashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard", "expense"],
    queryFn: async () => {
      const { data } = await api.get("/api/dashboard/expense");
      return data.data as ExpenseData;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeaderV2 title="Expense Dashboard" subtitle="Track and manage business expenses" />
        <div className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</div>
      </div>
    );
  }

  const statCards = [
    {
      label: "Total Expenses", value: `PGK ${fmt(data?.totalExpenses ?? 0)}`,
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
        </svg>
      ), accent: "from-[#2F7D43]/10",
    },
    {
      label: "Bills", value: data?.billCount ?? 0,
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
        </svg>
      ), accent: "from-[#D4A934]/10",
    },
    {
      label: "Unpaid Expenses", value: `PGK ${fmt(data?.unpaidExpenses ?? 0)}`,
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
        </svg>
      ), accent: "from-[#8B4513]/10",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="Expense Dashboard" subtitle="Track and manage business expenses" />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {statCards.map((card) => (
          <div
            key={card.label}
            style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}
            className="relative overflow-hidden border rounded-xl p-4 transition-all duration-200 hover:shadow-sm"
          >
            <div className={`absolute top-0 left-0 w-24 h-24 bg-gradient-to-br ${card.accent} to-transparent rounded-br-full`} />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-2">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text-muted)" }}>
                  {card.icon}
                </div>
              </div>
              <p className="text-lg font-bold tracking-tight mb-0.5" style={{ color: "var(--color-text)" }}>{card.value}</p>
              <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>{card.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
        <div className="px-5 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
          <h3 className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>Expense Accounts</h3>
          <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>By balance</p>
        </div>
        <div className="divide-y" style={{ borderColor: "var(--color-border)" }}>
          {(data?.expenseAccounts ?? []).length === 0 ? (
            <p className="text-sm text-center py-8" style={{ color: "var(--color-text-muted)" }}>No expense accounts</p>
          ) : (
            (data?.expenseAccounts ?? []).map((acct) => (
              <div key={acct.code} className="flex items-center justify-between px-5 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate" style={{ color: "var(--color-text)" }}>{acct.code} — {acct.name}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
