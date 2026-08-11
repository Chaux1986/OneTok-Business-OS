import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, EmptyState, StatusBadge } from "../components/index.js";

interface BalanceSheetLine {
  code: string;
  name: string;
  amount: string;
}

interface BalanceSheetData {
  assets: BalanceSheetLine[];
  liabilities: BalanceSheetLine[];
  equity: BalanceSheetLine[];
  totalAssets: string;
  totalLiabilities: string;
  totalEquity: string;
}

interface Period {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: string;
}

function SectionCard({ title, total, lines }: { title: string; total: string; lines: BalanceSheetLine[] }) {
  return (
    <div className="card">
      <div className="px-6 py-4 border-b flex justify-between items-center" style={{ borderColor: "var(--color-border)" }}>
        <h3 className="text-base font-semibold" style={{ color: "var(--color-text)" }}>{title}</h3>
        <span className="text-sm font-mono font-semibold" style={{ color: "var(--color-text)" }}>
          {Number(total).toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </span>
      </div>
      {lines.length === 0 ? (
        <div className="p-6 text-center text-sm" style={{ color: "var(--color-text-muted)" }}>No items</div>
      ) : (
        <table className="w-full">
          <thead>
            <tr className="border-b" style={{ borderColor: "var(--color-border)" }}>
              <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Code</th>
              <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Name</th>
              <th className="text-right px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => (
              <tr key={line.code} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                <td className="px-6 py-2">
                  <span className="text-sm font-mono font-medium" style={{ color: "var(--color-text)" }}>{line.code}</span>
                </td>
                <td className="px-6 py-2">
                  <span className="text-sm" style={{ color: "var(--color-text)" }}>{line.name}</span>
                </td>
                <td className="px-6 py-2 text-right">
                  <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>
                    {Number(line.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export function BalanceSheetPage() {
  const [periodId, setPeriodId] = useState("");

  const { data: periods = [] } = useQuery({
    queryKey: ["periods"],
    queryFn: async () => {
      const { data } = await api.get("/periods");
      return data.data as Period[];
    },
  });

  const { data: balanceSheet, isLoading } = useQuery({
    queryKey: ["balance-sheet", periodId],
    queryFn: async () => {
      const { data } = await api.get(`/reports/balance-sheet?periodId=${periodId}`);
      return data.data as BalanceSheetData;
    },
    enabled: !!periodId,
  });

  const isBalanced = balanceSheet
    ? Number(balanceSheet.totalAssets) === Number(balanceSheet.totalLiabilities) + Number(balanceSheet.totalEquity)
    : false;

  return (
    <div className="page-container">
      <PageHeaderV2
        title="Balance Sheet"
        subtitle="Statement of financial position"
      />

      <div className="card mb-4 p-4">
        <label className="label">Select Period</label>
        <select
          value={periodId}
          onChange={(e) => setPeriodId(e.target.value)}
          className="select"
        >
          <option value="">Select a period</option>
          {periods.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.startDate} to {p.endDate}) [{p.status}]
            </option>
          ))}
        </select>
      </div>

      {!periodId && (
        <EmptyState
          title="Select a period"
          description="Choose an accounting period above to view the balance sheet."
        />
      )}

      {isLoading && (
        <div className="card p-6 text-center text-sm" style={{ color: "var(--color-text-muted)" }}>Loading balance sheet...</div>
      )}

      {balanceSheet && (
        <>
          <div className="card mb-4">
            <div className="px-6 py-4 border-b flex justify-between items-center" style={{ borderColor: "var(--color-border)" }}>
              <h2 className="text-lg font-semibold" style={{ color: "var(--color-text)" }}>Accounting Equation</h2>
              <StatusBadge status={isBalanced ? "Balanced" : "Out of Balance"} variant={isBalanced ? "success" : "danger"} />
            </div>
          </div>

          <div className="space-y-4 mb-6">
            <SectionCard title="Assets" total={balanceSheet.totalAssets} lines={balanceSheet.assets} />
            <SectionCard title="Liabilities" total={balanceSheet.totalLiabilities} lines={balanceSheet.liabilities} />
            <SectionCard title="Equity" total={balanceSheet.totalEquity} lines={balanceSheet.equity} />
          </div>

          <div className="card">
            <div className="px-6 py-3 border-t-2" style={{ borderColor: "var(--color-border)", backgroundColor: "var(--color-surface)" }}>
              <div className="flex justify-end gap-8 text-sm font-semibold" style={{ color: "var(--color-text)" }}>
                <span>Total Assets: <span className="font-mono">{Number(balanceSheet.totalAssets).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></span>
                <span>Total Liabilities: <span className="font-mono">{Number(balanceSheet.totalLiabilities).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></span>
                <span>Total Equity: <span className="font-mono">{Number(balanceSheet.totalEquity).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span></span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
