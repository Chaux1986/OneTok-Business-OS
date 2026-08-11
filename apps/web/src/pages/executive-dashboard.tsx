import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2 } from "../components/index.js";

interface ExecutiveData {
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
  customerCount: number;
  activeCustomerCount: number;
  supplierCount: number;
  productCount: number;
  employeeCount: number;
  cashBalance: number;
}

const STAT_COLORS = ["#2F7D43", "#D4A934", "#8B4513", "#24130A", "#CC7722", "#4A6FD4"];

export function ExecutiveDashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard", "executive"],
    queryFn: async () => {
      const { data } = await api.get("/api/dashboard/executive");
      return data.data as ExecutiveData;
    },
  });

  const stats = useMemo(() => {
    if (!data) return [];
    return [
      { label: "Total Revenue", value: `PGK ${data.totalRevenue.toLocaleString()}`, icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ), accent: "from-[#2F7D43]/10" },
      { label: "Total Expenses", value: `PGK ${data.totalExpenses.toLocaleString()}`, icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
        </svg>
      ), accent: "from-[#D4A934]/10" },
      { label: "Net Profit", value: `PGK ${data.netProfit.toLocaleString()}`, icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5" />
        </svg>
      ), accent: "from-[#8B4513]/10" },
      { label: "Active Customers", value: data.activeCustomerCount, icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
        </svg>
      ), accent: "from-[#24130A]/10" },
      { label: "Employees", value: data.employeeCount, icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07" />
        </svg>
      ), accent: "from-[#CC7722]/10" },
      { label: "Cash Balance", value: `PGK ${data.cashBalance.toLocaleString()}`, icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
        </svg>
      ), accent: "from-[#4A6FD4]/10" },
    ];
  }, [data]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeaderV2 title="Executive Dashboard" subtitle="High-level business overview" />
        <div className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="Executive Dashboard" subtitle="High-level business overview" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {stats.map((stat, i) => (
          <div
            key={stat.label}
            style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}
            className="relative overflow-hidden border rounded-xl p-4 transition-all duration-200 hover:shadow-sm"
          >
            <div className={`absolute top-0 left-0 w-24 h-24 bg-gradient-to-br ${stat.accent} to-transparent rounded-br-full`} />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-2">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text-muted)" }}>
                  {stat.icon}
                </div>
              </div>
              <p className="text-lg font-bold tracking-tight mb-0.5" style={{ color: "var(--color-text)" }}>{stat.value}</p>
              <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border p-5" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Customer Count</p>
          <p className="text-2xl font-bold" style={{ color: "var(--color-text)" }}>{data?.customerCount ?? 0}</p>
        </div>
        <div className="rounded-xl border p-5" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Supplier Count</p>
          <p className="text-2xl font-bold" style={{ color: "var(--color-text)" }}>{data?.supplierCount ?? 0}</p>
        </div>
        <div className="rounded-xl border p-5" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Product Count</p>
          <p className="text-2xl font-bold" style={{ color: "var(--color-text)" }}>{data?.productCount ?? 0}</p>
        </div>
      </div>
    </div>
  );
}
