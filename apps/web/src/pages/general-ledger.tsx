import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, EmptyState } from "../components/index.js";
import { useState } from "react";

interface LedgerEntry {
  accountId: string; accountCode: string; accountName: string; accountType: string;
  openingBalance: number; closingBalance: number;
  transactions: { date: string; number: string; description: string; debit: number; credit: number; balance: number }[];
}

export function GeneralLedgerPage() {
  const [selectedAccount, setSelectedAccount] = useState<string>("");

  const { data, isLoading } = useQuery({
    queryKey: ["general-ledger", selectedAccount],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedAccount) params.set("accountId", selectedAccount);
      const { data } = await api.get(`/api/general-ledger?${params}`);
      return data.data as LedgerEntry[];
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeaderV2 title="General Ledger" subtitle="View all transactions per account with running balances" />
        <div className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="General Ledger" subtitle="View all transactions per account with running balances" />

      <div className="space-y-4">
        {(data ?? []).length === 0 ? (
          <EmptyState title="No ledger data" description="No journal entries found for the selected criteria." />
        ) : (
          (data ?? []).map((entry) => (
            <details key={entry.accountId} className="rounded-xl border overflow-hidden" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
              <summary className="px-5 py-3 cursor-pointer flex items-center justify-between hover:opacity-80" style={{ borderColor: "var(--color-border)" }}>
                <div>
                  <span className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>{entry.accountCode} — {entry.accountName}</span>
                  <span className="text-xs ml-2 px-2 py-0.5 rounded" style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text-muted)" }}>{entry.accountType}</span>
                </div>
                <span className="text-sm font-mono font-medium" style={{ color: entry.closingBalance >= 0 ? "#16a34a" : "#dc2626" }}>
                  Balance: {entry.closingBalance.toLocaleString()}
                </span>
              </summary>
              <div className="border-t" style={{ borderColor: "var(--color-border)" }}>
                {entry.transactions.length === 0 ? (
                  <p className="text-sm text-center py-6" style={{ color: "var(--color-text-muted)" }}>No transactions</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr style={{ backgroundColor: "var(--color-surface)" }}>
                          <th className="text-left px-4 py-2 font-medium" style={{ color: "var(--color-text-secondary)" }}>Date</th>
                          <th className="text-left px-4 py-2 font-medium" style={{ color: "var(--color-text-secondary)" }}>Number</th>
                          <th className="text-left px-4 py-2 font-medium" style={{ color: "var(--color-text-secondary)" }}>Description</th>
                          <th className="text-right px-4 py-2 font-medium" style={{ color: "var(--color-text-secondary)" }}>Debit</th>
                          <th className="text-right px-4 py-2 font-medium" style={{ color: "var(--color-text-secondary)" }}>Credit</th>
                          <th className="text-right px-4 py-2 font-medium" style={{ color: "var(--color-text-secondary)" }}>Balance</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y" style={{ borderColor: "var(--color-border)" }}>
                        {entry.transactions.map((t, i) => (
                          <tr key={i}>
                            <td className="px-4 py-2" style={{ color: "var(--color-text)" }}>{t.date}</td>
                            <td className="px-4 py-2 font-mono" style={{ color: "var(--color-text)" }}>{t.number}</td>
                            <td className="px-4 py-2" style={{ color: "var(--color-text-secondary)" }}>{t.description}</td>
                            <td className="px-4 py-2 text-right font-mono" style={{ color: "#16a34a" }}>{t.debit > 0 ? t.debit.toLocaleString() : ""}</td>
                            <td className="px-4 py-2 text-right font-mono" style={{ color: "#dc2626" }}>{t.credit > 0 ? t.credit.toLocaleString() : ""}</td>
                            <td className="px-4 py-2 text-right font-mono font-medium" style={{ color: "var(--color-text)" }}>{t.balance.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </details>
          ))
        )}
      </div>
    </div>
  );
}
