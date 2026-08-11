import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2 } from "../components/index.js";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
} from "recharts";

interface FinancialData {
  totalRevenue: number;
  totalPaid: number;
  totalOverdue: number;
  totalExpenses: number;
  totalUnpaid: number;
  accounts: { id: string; code: string; name: string; type: string }[];
}

const PIE_COLORS = ["#2F7D43", "#D4A934", "#8B4513"];

function fmt(n: number) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2 });
}

export function FinancialDashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard", "financial"],
    queryFn: async () => {
      const { data } = await api.get("/api/dashboard/financial");
      return data.data as FinancialData;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeaderV2 title="Financial Dashboard" subtitle="Revenue, expenses and aging summary" />
        <div className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</div>
      </div>
    );
  }

  const revenueUnpaid = useMemo(() => {
    if (!data) return 0;
    return Math.max(0, data.totalRevenue - data.totalPaid - data.totalOverdue);
  }, [data]);

  const revenuePieData = useMemo(() => {
    if (!data) return [];
    return [
      { name: "Paid", value: data.totalPaid },
      { name: "Overdue", value: data.totalOverdue },
      { name: "Unpaid", value: revenueUnpaid },
    ];
  }, [data, revenueUnpaid]);

  const summaryCards = [
    {
      label: "Total Revenue", value: `PGK ${fmt(data?.totalRevenue ?? 0)}`,
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ), accent: "from-[#2F7D43]/10",
    },
    {
      label: "Total Expenses", value: `PGK ${fmt(data?.totalExpenses ?? 0)}`,
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
        </svg>
      ), accent: "from-[#D4A934]/10",
    },
    {
      label: "Unpaid Revenue", value: `PGK ${fmt(revenueUnpaid)}`,
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
        </svg>
      ), accent: "from-[#8B4513]/10",
    },
    {
      label: "Unpaid Expenses", value: `PGK ${fmt(data?.totalUnpaid ?? 0)}`,
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
        </svg>
      ), accent: "from-[#24130A]/10",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="Financial Dashboard" subtitle="Revenue, expenses and aging summary" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((card) => (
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border p-5" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>Revenue by Status</h3>
              <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>Paid vs overdue vs unpaid</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={revenuePieData}
                  cx="50%" cy="50%"
                  innerRadius={55} outerRadius={90}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {revenuePieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: "10px", border: "1px solid var(--color-border)", backgroundColor: "var(--color-card)" }}
                   
                  formatter={(value: any) => [`PGK ${fmt(Number(value))}`, undefined]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-2 justify-center">
            {revenuePieData.map((entry, i) => (
              <div key={entry.name} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded" style={{ backgroundColor: PIE_COLORS[i] }} />
                <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>{entry.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Accounts list */}
        <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <div className="px-5 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
            <h3 className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>Accounts</h3>
            <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>All financial accounts</p>
          </div>
          <div className="divide-y" style={{ borderColor: "var(--color-border)" }}>
            {(data?.accounts ?? []).length === 0 ? (
              <p className="text-sm text-center py-8" style={{ color: "var(--color-text-muted)" }}>No accounts</p>
            ) : (
              (data?.accounts ?? []).map((acct) => (
                <div key={acct.code} className="flex items-center justify-between px-5 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: "var(--color-text)" }}>{acct.code} — {acct.name}</p>
                    <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>{acct.type}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
