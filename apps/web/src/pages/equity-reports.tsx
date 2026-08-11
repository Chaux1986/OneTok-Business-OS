import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, EmptyState } from "../components/index.js";
import { useMemo } from "react";

export function EquityReportsPage() {
  const { data: rawData = {} } = useQuery({
    queryKey: ["reports", "balance-sheet"],
    queryFn: async () => { const { data } = await api.get("/api/reports/balance-sheet"); return data.data ?? {}; },
  });

  const equityItems = useMemo(() => rawData.equity ?? [], [rawData]);
  const totalEquity = useMemo(() => rawData.totalEquity ?? 0, [rawData]);

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="Statement of Changes in Equity" subtitle="Detailed equity breakdown" />

      {equityItems.length === 0 ? (
        <EmptyState title="No equity data" description="No equity accounts found." />
      ) : (
        <div className="rounded-xl border overflow-hidden max-w-2xl" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ backgroundColor: "var(--color-surface)" }}>
                <th className="text-left px-5 py-3 font-medium" style={{ color: "var(--color-text-secondary)" }}>Account</th>
                <th className="text-right px-5 py-3 font-medium" style={{ color: "var(--color-text-secondary)" }}>Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: "var(--color-border)" }}>
              {equityItems.map((item: { code: string; name: string; amount: number }, i: number) => (
                <tr key={item.code || i}>
                  <td className="px-5 py-3" style={{ color: "var(--color-text)" }}>
                    <span className="font-medium">{item.code}</span> — {item.name}
                  </td>
                  <td className="px-5 py-3 text-right font-mono font-medium" style={{ color: item.amount >= 0 ? "#16a34a" : "#dc2626" }}>
                    PGK {Math.abs(item.amount).toLocaleString()}
                  </td>
                </tr>
              ))}
              <tr className="font-semibold" style={{ backgroundColor: "var(--color-surface)" }}>
                <td className="px-5 py-3" style={{ color: "var(--color-text)" }}>Total Equity</td>
                <td className="px-5 py-3 text-right font-mono" style={{ color: "var(--color-text)" }}>PGK {Math.abs(totalEquity).toLocaleString()}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
