import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2 } from "../components/index.js";
import { useMemo } from "react";

function GaugeCard({ label, value, maxScore = 100 }: { label: string; value: number; maxScore?: number }) {
  const pct = Math.min(value / maxScore, 1);
  const color = value > 70 ? "#16a34a" : value > 40 ? "#ca8a04" : "#dc2626";
  const circumference = 2 * Math.PI * 36;
  const offset = circumference * (1 - pct);

  return (
    <div className="rounded-xl border p-5 flex flex-col items-center" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
      <p className="text-xs font-medium mb-3" style={{ color: "var(--color-text-muted)" }}>{label}</p>
      <svg width="90" height="90" viewBox="0 0 90 90" className="-rotate-90">
        <circle cx="45" cy="45" r="36" fill="none" stroke="var(--color-border)" strokeWidth="6" />
        <circle cx="45" cy="45" r="36" fill="none" stroke={color} strokeWidth="6" strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" />
      </svg>
      <p className="text-lg font-bold mt-2" style={{ color }}>{value.toFixed(0)}</p>
    </div>
  );
}

export function BusinessHealthScorePage() {
  const { data: rawData = {} } = useQuery({
    queryKey: ["dashboard", "health-score"],
    queryFn: async () => { const { data } = await api.get("/api/dashboard/health-score"); return data.data ?? {}; },
  });

  const overallScore = useMemo(() => Number(rawData.overallScore ?? 0), [rawData]);

  const overallColor = overallScore > 70 ? "#16a34a" : overallScore > 40 ? "#ca8a04" : "#dc2626";

  const gaugeLabels: { key: string; label: string }[] = [
    { key: "profitabilityScore", label: "Profitability" },
    { key: "liquidityScore", label: "Liquidity" },
    { key: "efficiencyScore", label: "Efficiency" },
    { key: "growthScore", label: "Growth" },
  ];

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="Business Health Score" subtitle="Overall business health assessment" />

      <div
        className="rounded-xl border p-8 flex flex-col items-center justify-center"
        style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}
      >
        <p className="text-sm font-medium mb-2" style={{ color: "var(--color-text-muted)" }}>Overall Health Score</p>
        <p className="text-6xl font-bold tracking-tight" style={{ color: overallColor }}>{overallScore.toFixed(0)}</p>
        <p className="text-sm mt-2" style={{ color: overallScore > 70 ? "#16a34a" : overallScore > 40 ? "#ca8a04" : "#dc2626" }}>
          {overallScore > 70 ? "Healthy" : overallScore > 40 ? "Fair" : "Critical"}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {gaugeLabels.map(({ key, label }) => (
          <GaugeCard key={key} label={label} value={Number(rawData[key] ?? 0)} />
        ))}
      </div>

      <div className="rounded-xl border p-5" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
        <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--color-text)" }}>Underlying Data</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-lg" style={{ backgroundColor: "var(--color-surface)" }}>
            <p className="text-xs font-medium" style={{ color: "var(--color-text-muted)" }}>Profit Margin</p>
            <p className="text-xl font-bold mt-1" style={{ color: "var(--color-text)" }}>{Number(rawData.profitMargin ?? 0).toFixed(1)}%</p>
          </div>
          <div className="p-4 rounded-lg" style={{ backgroundColor: "var(--color-surface)" }}>
            <p className="text-xs font-medium" style={{ color: "var(--color-text-muted)" }}>Cash Balance</p>
            <p className="text-xl font-bold mt-1" style={{ color: "var(--color-text)" }}>PGK {Number(rawData.cashBalance ?? 0).toLocaleString()}</p>
          </div>
          <div className="p-4 rounded-lg" style={{ backgroundColor: "var(--color-surface)" }}>
            <p className="text-xs font-medium" style={{ color: "var(--color-text-muted)" }}>Customer Count</p>
            <p className="text-xl font-bold mt-1" style={{ color: "var(--color-text)" }}>{(rawData.customerCount ?? 0).toLocaleString()}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
