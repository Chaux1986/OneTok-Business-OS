import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, EmptyState } from "../components/index.js";
import { useMemo } from "react";

export function ConsolidatedFinancialsPage() {
  const { data: rawData = {} } = useQuery({
    queryKey: ["consolidated-financials"],
    queryFn: async () => { const { data } = await api.get("/api/consolidation/report"); return data.data ?? {}; },
  });

  const consolidated = useMemo(() => rawData.consolidated ?? [], [rawData]);

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="Consolidated Financial Statements" subtitle="Multi-entity consolidated reporting" />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border p-5" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Total Assets</p>
          <p className="text-2xl font-bold" style={{ color: "#16a34a" }}>PGK {Number(rawData.totalAssets ?? 0).toLocaleString()}</p>
        </div>
        <div className="rounded-xl border p-5" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Total Liabilities</p>
          <p className="text-2xl font-bold" style={{ color: "#dc2626" }}>PGK {Number(rawData.totalLiabilities ?? 0).toLocaleString()}</p>
        </div>
        <div className="rounded-xl border p-5" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Total Equity</p>
          <p className="text-2xl font-bold" style={{ color: "var(--color-text)" }}>PGK {Number(rawData.totalEquity ?? 0).toLocaleString()}</p>
        </div>
      </div>

      <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>Subsidiaries: {rawData.subsidiaryCount ?? 0}</p>

      <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
        <div className="px-5 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
          <h3 className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>Consolidated Accounts</h3>
        </div>
        {consolidated.length === 0 ? (
          <EmptyState title="No data" description="Set up consolidation mappings first." />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr style={{ backgroundColor: "var(--color-surface)" }}>
                <th className="text-left px-5 py-3 font-medium" style={{ color: "var(--color-text-secondary)" }}>Account</th>
                <th className="text-right px-5 py-3 font-medium" style={{ color: "var(--color-text-secondary)" }}>Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: "var(--color-border)" }}>
              {consolidated.map((item: { accountId: string; code: string; name: string; amount: number; ownership: number }, i: number) => (
                <tr key={item.accountId || i}>
                  <td className="px-5 py-3">
                    <span className="font-medium" style={{ color: "var(--color-text)" }}>{item.code}</span>
                    <span className="ml-2" style={{ color: "var(--color-text-secondary)" }}>{item.name}</span>
                    <span className="ml-2 text-xs px-1.5 py-0.5 rounded" style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text-muted)" }}>
                      {Math.round(item.ownership * 100)}%
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right font-mono font-medium" style={{ color: item.amount >= 0 ? "#16a34a" : "#dc2626" }}>
                    PGK {Math.abs(item.amount).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
