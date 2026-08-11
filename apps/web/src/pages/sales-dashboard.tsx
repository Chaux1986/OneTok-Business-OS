import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2 } from "../components/index.js";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from "recharts";

interface SalesData {
  totalRevenue: number;
  invoiceCount: number;
  quoteConversionRate: number;
  revenueByStatus: { status: string; value: number }[];
  customerRevenue: { customerId: string; revenue: number }[];
}

const BAR_COLORS: Record<string, string> = {
  paid: "#2F7D43",
  posted: "#D4A934",
  overdue: "#DC2626",
  draft: "#6B7280",
  unpaid: "#8B4513",
};

function fmt(n: number) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2 });
}

export function SalesDashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard", "sales"],
    queryFn: async () => {
      const { data } = await api.get("/api/dashboard/sales");
      return data.data as SalesData;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeaderV2 title="Sales Dashboard" subtitle="Revenue, invoices and conversion metrics" />
        <div className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</div>
      </div>
    );
  }

  const statCards = [
    {
      label: "Total Revenue", value: `PGK ${fmt(data?.totalRevenue ?? 0)}`,
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ), accent: "from-[#2F7D43]/10",
    },
    {
      label: "Invoices", value: data?.invoiceCount ?? 0,
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
        </svg>
      ), accent: "from-[#D4A934]/10",
    },
    {
      label: "Quote Conversion", value: data ? `${(data.quoteConversionRate / 100).toFixed(1)}%` : "0%",
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zM3.75 12h.007v.008H3.75V12zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm-.375 5.25h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
        </svg>
      ), accent: "from-[#8B4513]/10",
    },
  ];

  const revenueBarData = useMemo(() => {
    if (!data?.revenueByStatus) return [];
    return data.revenueByStatus.map((r) => ({
      ...r,
      fill: BAR_COLORS[r.status] ?? "#6B7280",
    }));
  }, [data]);

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="Sales Dashboard" subtitle="Revenue, invoices and conversion metrics" />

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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border p-5" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>Revenue by Status</h3>
              <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>Breakdown by invoice status</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueBarData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" strokeOpacity={0.5} />
                <XAxis type="number" tick={{ fontSize: 11, fill: "var(--color-text-muted)" }} axisLine={false} tickLine={false} tickFormatter={(v) => `PGK ${(v / 1000).toFixed(0)}k`} />
                <YAxis type="category" dataKey="status" tick={{ fontSize: 12, fill: "var(--color-text-muted)" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: "10px", border: "1px solid var(--color-border)", backgroundColor: "var(--color-card)" }}
                   
                  formatter={(value: any) => [`PGK ${fmt(Number(value))}`, undefined]}
                />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} maxBarSize={36}>
                  {revenueBarData.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <div className="px-5 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
            <h3 className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>Top Customers</h3>
            <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>By revenue</p>
          </div>
          <div className="divide-y" style={{ borderColor: "var(--color-border)" }}>
            {(data?.customerRevenue ?? []).length === 0 ? (
              <p className="text-sm text-center py-8" style={{ color: "var(--color-text-muted)" }}>No customers yet</p>
            ) : (
              (data?.customerRevenue ?? []).map((c, i) => (
                <div key={c.customerId || i} className="flex items-center justify-between px-5 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium" style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text-muted)" }}>
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate" style={{ color: "var(--color-text)" }}>Customer {c.customerId}</p>
                    </div>
                  </div>
                  <span className="text-sm font-mono font-medium flex-shrink-0" style={{ color: "var(--color-text)" }}>
                    PGK {fmt(c.revenue)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
