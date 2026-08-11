import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2 } from "../components/index.js";
import { useMemo } from "react";

export function RetainedEarningsPage() {
  const { data: rawData = {} } = useQuery({
    queryKey: ["reports", "retained-earnings"],
    queryFn: async () => { const { data } = await api.get("/api/reports/profit-and-loss"); return data.data ?? {}; },
  });

  const { data: balanceData = {} } = useQuery({
    queryKey: ["reports", "balance-sheet-latest"],
    queryFn: async () => {
      const { data } = await api.get("/api/reports/balance-sheet");
      return data.data ?? {};
    },
  });

  const retainedEarnings = useMemo(() => {
    const equity = balanceData.equity ?? [];
    const reAccount = equity.find((a: { code: string }) => a.code === "300");
    const beginningBalance = reAccount ? Math.abs(reAccount.amount) : 0;
    const netIncome = rawData.netProfit ?? 0;
    return { beginningBalance, netIncome, endingBalance: beginningBalance + netIncome };
  }, [balanceData, rawData]);

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="Retained Earnings Statement" subtitle="Reconciliation of retained earnings" />

      <div className="rounded-xl border p-6 max-w-2xl" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
        <div className="space-y-4">
          <div className="flex justify-between py-2 border-b" style={{ borderColor: "var(--color-border)" }}>
            <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>Beginning Retained Earnings</span>
            <span className="text-sm font-mono font-medium" style={{ color: "var(--color-text)" }}>PGK {retainedEarnings.beginningBalance.toLocaleString()}</span>
          </div>
          <div className="flex justify-between py-2 border-b" style={{ borderColor: "var(--color-border)" }}>
            <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>Net Income (Loss)</span>
            <span className="text-sm font-mono font-medium" style={{ color: retainedEarnings.netIncome >= 0 ? "#16a34a" : "#dc2626" }}>
              {retainedEarnings.netIncome >= 0 ? "" : "("}PGK {Math.abs(retainedEarnings.netIncome).toLocaleString()}{retainedEarnings.netIncome >= 0 ? "" : ")"}
            </span>
          </div>
          <div className="flex justify-between py-3 border-t-2" style={{ borderColor: "var(--color-border)" }}>
            <span className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>Ending Retained Earnings</span>
            <span className="text-sm font-mono font-bold" style={{ color: "var(--color-text)" }}>PGK {retainedEarnings.endingBalance.toLocaleString()}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
