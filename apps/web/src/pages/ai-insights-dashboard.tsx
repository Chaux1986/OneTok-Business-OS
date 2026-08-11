import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2 } from "../components/index.js";
import { useMemo } from "react";

function SeverityBadge({ severity }: { severity: string }) {
  const colorMap: Record<string, string> = {
    high: "#dc2626",
    medium: "#ca8a04",
    low: "#2563eb",
  };
  const bgMap: Record<string, string> = {
    high: "rgba(220,38,38,0.1)",
    medium: "rgba(202,138,4,0.1)",
    low: "rgba(37,99,235,0.1)",
  };
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full"
      style={{ backgroundColor: bgMap[severity] || bgMap.low, color: colorMap[severity] || colorMap.low }}
    >
      {severity}
    </span>
  );
}

export function AiInsightsDashboardPage() {
  const { data: rawData = {} } = useQuery({
    queryKey: ["dashboard", "insights"],
    queryFn: async () => { const { data } = await api.get("/api/dashboard/insights"); return data.data ?? {}; },
  });

  const anomalies = useMemo(() => rawData.anomalies ?? [], [rawData]);
  const profitMargin = useMemo(() => Number(rawData.profitMargin ?? 0), [rawData]);
  const recommendation = useMemo(() => rawData.recommendation ?? "", [rawData]);
  const topExpenseAccounts = useMemo(() => rawData.topExpenseAccounts ?? [], [rawData]);

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="AI Insights Dashboard" subtitle="Anomaly detection, profit analysis, and recommendations" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border p-5" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--color-text)" }}>Detected Anomalies</h3>
          {anomalies.length === 0 ? (
            <p className="text-sm text-center py-8" style={{ color: "var(--color-text-muted)" }}>No anomalies detected</p>
          ) : (
            <div className="divide-y" style={{ borderColor: "var(--color-border)" }}>
              {anomalies.map((a: { type: string; severity: string; message: string }, i: number) => (
                <div key={a.type || i} className="flex items-center justify-between py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{a.message}</p>
                  </div>
                  <SeverityBadge severity={a.severity} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border p-5" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
            <h3 className="text-sm font-semibold mb-1" style={{ color: "var(--color-text)" }}>Profit Margin</h3>
            <p className="text-xs mb-3" style={{ color: "var(--color-text-muted)" }}>Current overall profit margin</p>
            <p className="text-3xl font-bold" style={{ color: profitMargin >= 0 ? "#16a34a" : "#dc2626" }}>
              {profitMargin.toFixed(1)}%
            </p>
          </div>

          <div className="rounded-xl border p-5" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
            <h3 className="text-sm font-semibold mb-1" style={{ color: "var(--color-text)" }}>Recommendation</h3>
            <p className="text-sm leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
              {recommendation || "No recommendations available"}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border p-5" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
        <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--color-text)" }}>Top Expense Accounts</h3>
        {topExpenseAccounts.length === 0 ? (
          <p className="text-sm text-center py-4" style={{ color: "var(--color-text-muted)" }}>No expense data available</p>
        ) : (
          <div className="divide-y" style={{ borderColor: "var(--color-border)" }}>
            {topExpenseAccounts.map((acc: { id: string; code: string; name: string; type: string }, i: number) => (
              <div key={acc.id || i} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span className="text-xs font-medium w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text-secondary)" }}>
                    {i + 1}
                  </span>
                  <span className="text-sm font-medium truncate" style={{ color: "var(--color-text)" }}>{acc.code} — {acc.name}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
