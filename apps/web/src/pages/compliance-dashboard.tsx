import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2 } from "../components/index.js";
import { useMemo } from "react";

export function ComplianceDashboardPage() {
  const { data: rawData = {} } = useQuery({
    queryKey: ["dashboard", "compliance"],
    queryFn: async () => { const { data } = await api.get("/api/dashboard/compliance"); return data.data ?? {}; },
  });

  const taxStats = [
    { label: "Total Returns", value: rawData.totalTaxReturns ?? 0, color: "var(--color-text)" },
    { label: "Filed", value: rawData.filedTaxReturns ?? 0, color: "#16a34a" },
    { label: "Due", value: rawData.dueTaxReturns ?? 0, color: "#ca8a04" },
    { label: "Overdue", value: rawData.overdueTaxReturns ?? 0, color: "#dc2626" },
  ];

  const auditStats = [
    { label: "Total Events", value: rawData.auditTotal ?? 0 },
    { label: "Last 7 Days", value: rawData.auditLastWeek ?? 0 },
  ];

  const recentActivity = useMemo(() => rawData.recentActivity ?? [], [rawData]);

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="Compliance Dashboard" subtitle="Tax returns, audit logs, and compliance activity" />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {taxStats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border p-5"
            style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}
          >
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>{stat.label}</p>
            <p className="text-2xl font-bold" style={{ color: stat.color }}>{stat.value.toLocaleString()}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 rounded-xl border p-5" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--color-text)" }}>Audit Log Summary</h3>
          <div className="space-y-3">
            {auditStats.map((s) => (
              <div key={s.label} className="flex items-center justify-between py-2 border-b" style={{ borderColor: "var(--color-border)" }}>
                <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{s.label}</span>
                <span className="text-lg font-bold" style={{ color: "var(--color-text)" }}>{s.value.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-2 rounded-xl border p-5" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--color-text)" }}>Recent Activity</h3>
          {recentActivity.length === 0 ? (
            <p className="text-sm text-center py-8" style={{ color: "var(--color-text-muted)" }}>No recent activity</p>
          ) : (
            <div className="divide-y" style={{ borderColor: "var(--color-border)" }}>
              {recentActivity.slice(0, 10).map((item: { id: string; action: string; createdAt: string }, i: number) => (
                <div key={item.id || i} className="flex items-center justify-between py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate" style={{ color: "var(--color-text)" }}>{item.action}</p>
                  </div>
                  <span className="text-xs flex-shrink-0 ml-3" style={{ color: "var(--color-text-muted)" }}>{item.createdAt}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
