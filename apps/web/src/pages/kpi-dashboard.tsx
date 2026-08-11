import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2 } from "../components/index.js";
import { useMemo } from "react";

export function KpiDashboardPage() {
  const { data: rawData = {} } = useQuery({
    queryKey: ["dashboard", "kpi"],
    queryFn: async () => { const { data } = await api.get("/api/dashboard/kpi"); return data.data ?? {}; },
  });

  const metrics = useMemo(() => [
    { label: "Revenue", value: `PGK ${Number(rawData.revenue ?? 0).toLocaleString()}`, accent: "#16a34a" },
    { label: "Expenses", value: `PGK ${Number(rawData.expenses ?? 0).toLocaleString()}`, accent: "#dc2626" },
    { label: "Profit", value: `PGK ${Number(rawData.profit ?? 0).toLocaleString()}`, accent: "#2563eb" },
    { label: "Profit Margin", value: `${Number(rawData.profitMargin ?? 0).toFixed(1)}%`, accent: "#ca8a04" },
    { label: "Invoice Count", value: (rawData.invoiceCount ?? 0).toLocaleString(), accent: "var(--color-text)" },
    { label: "Bill Count", value: (rawData.billCount ?? 0).toLocaleString(), accent: "var(--color-text)" },
    { label: "Posted Revenue", value: `PGK ${Number(rawData.postedRevenue ?? 0).toLocaleString()}`, accent: "#16a34a" },
    { label: "Customers", value: (rawData.customerCount ?? 0).toLocaleString(), accent: "#8b5cf6" },
    { label: "Suppliers", value: (rawData.supplierCount ?? 0).toLocaleString(), accent: "#f59e0b" },
    { label: "Products", value: (rawData.productCount ?? 0).toLocaleString(), accent: "#ec4899" },
    { label: "Employees", value: (rawData.employeeCount ?? 0).toLocaleString(), accent: "#06b6d4" },
  ], [rawData]);

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="KPI Dashboard" subtitle="Key performance indicators across the business" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {metrics.map((m) => (
          <div
            key={m.label}
            className="rounded-xl border p-5 relative overflow-hidden transition-all duration-200 hover:shadow-sm"
            style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}
          >
            <div className="absolute top-0 right-0 w-16 h-16 opacity-[0.08] rounded-bl-full" style={{ backgroundColor: m.accent }} />
            <p className="text-xs font-medium mb-1 relative" style={{ color: "var(--color-text-muted)" }}>{m.label}</p>
            <p className="text-2xl font-bold tracking-tight relative" style={{ color: "var(--color-text)" }}>{m.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
