import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2 } from "../components/index.js";
import { useMemo } from "react";

export function CashFlowDashboardPage() {
  const { data: rawData = {} } = useQuery({
    queryKey: ["dashboard", "cash-flow"],
    queryFn: async () => { const { data } = await api.get("/api/dashboard/cash-flow"); return data.data ?? {}; },
  });

  const inflow = useMemo(() => Number(rawData.totalInflow ?? 0), [rawData]);
  const outflow = useMemo(() => Number(rawData.totalOutflow ?? 0), [rawData]);
  const netCashFlow = useMemo(() => Number(rawData.netCashFlow ?? 0), [rawData]);
  const bankBalance = useMemo(() => Number(rawData.bankBalance ?? 0), [rawData]);

  const stats = [
    { label: "Total Inflow", value: `PGK ${inflow.toLocaleString()}`, color: "#16a34a" },
    { label: "Total Outflow", value: `PGK ${outflow.toLocaleString()}`, color: "#dc2626" },
    { label: "Net Cash Flow", value: `PGK ${netCashFlow.toLocaleString()}`, color: netCashFlow >= 0 ? "#16a34a" : "#dc2626" },
    { label: "Bank Balance", value: `PGK ${bankBalance.toLocaleString()}`, color: "#2563eb" },
  ];

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="Cash Flow Dashboard" subtitle="Monitor cash inflows, outflows, and bank balances" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border p-5"
            style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}
          >
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>{stat.label}</p>
            <p className="text-2xl font-bold" style={{ color: stat.color }}>{stat.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
