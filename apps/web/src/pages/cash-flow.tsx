import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, EmptyState } from "../components/index.js";

interface CashFlowItem {
  accountCode: string;
  accountName: string;
  amount: number;
}

interface CashFlowData {
  operating: CashFlowItem[];
  investing: CashFlowItem[];
  financing: CashFlowItem[];
  totalOperating: number;
  totalInvesting: number;
  totalFinancing: number;
  netCashFlow: number;
}

function toDateString(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function useCurrentMonth() {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return { from: toDateString(first), to: toDateString(last) };
}

function fmt(n: number) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2 });
}

function SectionCard({ title, items, total }: { title: string; items: CashFlowItem[]; total: number }) {
  return (
    <div className="card">
      <div className="px-6 py-4 border-b flex justify-between items-center" style={{ borderColor: "var(--color-border)" }}>
        <h3 className="text-base font-semibold" style={{ color: "var(--color-text)" }}>{title}</h3>
        <span className={`text-sm font-mono font-semibold ${total >= 0 ? "" : "text-red-600"}`}>
          {total >= 0 ? fmt(total) : `(${fmt(Math.abs(total))})`}
        </span>
      </div>
      {items.length === 0 ? (
        <div className="p-6 text-center text-sm" style={{ color: "var(--color-text-muted)" }}>No transactions</div>
      ) : (
        <table className="w-full">
          <thead>
            <tr className="border-b" style={{ borderColor: "var(--color-border)" }}>
              <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Account</th>
              <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Name</th>
              <th className="text-right px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.accountCode} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                <td className="px-6 py-3 text-sm font-mono" style={{ color: "var(--color-text)" }}>{item.accountCode}</td>
                <td className="px-6 py-3 text-sm" style={{ color: "var(--color-text)" }}>{item.accountName}</td>
                <td className={`px-6 py-3 text-sm font-mono text-right ${item.amount >= 0 ? "" : "text-red-600"}`}>
                  {item.amount >= 0 ? fmt(item.amount) : `(${fmt(Math.abs(item.amount))})`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export function CashFlowPage() {
  const { from, to } = useCurrentMonth();
  const [fromDate, setFromDate] = useState(from);
  const [toDate, setToDate] = useState(to);

  const { data, isLoading } = useQuery({
    queryKey: ["cash-flow", fromDate, toDate],
    queryFn: async () => {
      const { data } = await api.get(`/reports/cash-flow?fromDate=${fromDate}&toDate=${toDate}`);
      return data.data as CashFlowData;
    },
  });

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="Cash Flow Statement" subtitle="Track cash inflows and outflows" />

      <div className="flex items-center gap-3">
        <label className="text-sm font-medium" style={{ color: "var(--color-text)" }}>From:</label>
        <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="input max-w-[200px]" />
        <label className="text-sm font-medium" style={{ color: "var(--color-text)" }}>To:</label>
        <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="input max-w-[200px]" />
      </div>

      {isLoading ? (
        <div className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</div>
      ) : data ? (
        <div className="space-y-6">
          <SectionCard title="Operating Activities" items={data.operating} total={data.totalOperating} />
          <SectionCard title="Investing Activities" items={data.investing} total={data.totalInvesting} />
          <SectionCard title="Financing Activities" items={data.financing} total={data.totalFinancing} />

          <div className="card">
            <div className="px-6 py-4 flex justify-between items-center">
              <span className="text-base font-bold" style={{ color: "var(--color-text)" }}>Net Cash Flow</span>
              <span className={`text-base font-mono font-bold ${data.netCashFlow >= 0 ? "" : "text-red-600"}`}>
                {data.netCashFlow >= 0 ? fmt(data.netCashFlow) : `(${fmt(Math.abs(data.netCashFlow))})`}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <EmptyState title="No data for selected period" />
      )}
    </div>
  );
}
