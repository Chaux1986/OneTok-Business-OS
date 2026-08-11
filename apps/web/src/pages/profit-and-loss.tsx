import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, EmptyState } from "../components/index.js";

interface PnLItem {
  code: string;
  name: string;
  amount: number;
}

interface PnLReport {
  income: PnLItem[];
  costOfGoodsSold: PnLItem[];
  expenses: PnLItem[];
  otherIncome: PnLItem[];
  otherExpenses: PnLItem[];
  totalIncome: number;
  totalCOGS: number;
  grossProfit: number;
  totalExpenses: number;
  totalOtherIncome: number;
  totalOtherExpenses: number;
  netProfit: number;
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

function fmt(amount: number) {
  return Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2 });
}

function SectionCard({ title, items, total, totalLabel }: {
  title: string;
  items: PnLItem[];
  total: number;
  totalLabel?: string;
}) {
  return (
    <div className="card" style={{ backgroundColor: "var(--color-card)" }}>
      <div className="px-6 py-4 border-b" style={{ borderColor: "color-mix(in srgb, var(--color-text) 15%, transparent)" }}>
        <h3 className="text-base font-semibold" style={{ color: "var(--color-text)" }}>{title}</h3>
      </div>
      {items.length === 0 ? (
        <div className="px-6 py-4">
          <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>No items</p>
        </div>
      ) : (
        <div>
          {items.map((item) => (
            <div key={item.code} className="flex items-center justify-between px-6 py-2.5 border-b last:border-b-0" style={{ borderColor: "color-mix(in srgb, var(--color-text) 8%, transparent)" }}>
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-xs font-mono" style={{ color: "var(--color-text-muted)" }}>{item.code}</span>
                <span className="text-sm truncate" style={{ color: "var(--color-text)" }}>{item.name}</span>
              </div>
              <span className="text-sm font-mono whitespace-nowrap" style={{ color: "var(--color-text)" }}>
                {fmt(item.amount)}
              </span>
            </div>
          ))}
        </div>
      )}
      <div className="px-6 py-3 border-t" style={{ borderColor: "color-mix(in srgb, var(--color-text) 15%, transparent)", backgroundColor: "var(--color-surface)" }}>
        <div className="flex justify-between items-center">
          <span className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>{totalLabel || `${title} Total`}</span>
          <span className="text-sm font-semibold font-mono" style={{ color: "var(--color-text)" }}>{fmt(total)}</span>
        </div>
      </div>
    </div>
  );
}

export function ProfitAndLossPage() {
  const defaults = useCurrentMonth();
  const [fromDate, setFromDate] = useState(defaults.from);
  const [toDate, setToDate] = useState(defaults.to);

  const { data: report, isLoading } = useQuery({
    queryKey: ["profit-and-loss", fromDate, toDate],
    queryFn: async () => {
      const { data } = await api.get("/reports/profit-and-loss", {
        params: { fromDate, toDate },
      });
      return data.data as PnLReport;
    },
  });

  const netColor = report
    ? report.netProfit >= 0
      ? "var(--color-success, #22c55e)"
      : "var(--color-danger, #ef4444)"
    : "var(--color-text)";

  return (
    <div className="page-container">
      <PageHeaderV2
        title="Profit & Loss"
        subtitle="Statement of comprehensive income"
      />

      <div className="card mb-6 p-4" style={{ backgroundColor: "var(--color-card)" }}>
        <div className="flex items-end gap-4">
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--color-text-secondary)" }}>From</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="select"
              style={{
                backgroundColor: "var(--color-surface)",
                color: "var(--color-text)",
                border: "1px solid color-mix(in srgb, var(--color-text) 15%, transparent)",
              }}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: "var(--color-text-secondary)" }}>To</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="select"
              style={{
                backgroundColor: "var(--color-surface)",
                color: "var(--color-text)",
                border: "1px solid color-mix(in srgb, var(--color-text) 15%, transparent)",
              }}
            />
          </div>
        </div>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-[#D39A29] border-t-transparent rounded-full animate-spin" />
            <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>Loading report...</p>
          </div>
        </div>
      )}

      {!isLoading && !report && (
        <EmptyState
          title="No report data"
          description="Select a date range to view the Profit & Loss statement."
        />
      )}

      {report && (
        <div className="space-y-4">
          <SectionCard title="Income / Revenue" items={report.income} total={report.totalIncome} totalLabel="Total Income" />

          <SectionCard title="Cost of Goods Sold" items={report.costOfGoodsSold} total={report.totalCOGS} totalLabel="Total COGS" />

          <div className="card px-6 py-4" style={{ backgroundColor: "color-mix(in srgb, var(--color-text) 5%, transparent)" }}>
            <div className="flex justify-between items-center">
              <span className="text-base font-bold" style={{ color: "var(--color-text)" }}>Gross Profit</span>
              <span className="text-base font-bold font-mono" style={{ color: "var(--color-text)" }}>{fmt(report.grossProfit)}</span>
            </div>
          </div>

          <SectionCard title="Expenses" items={report.expenses} total={report.totalExpenses} totalLabel="Total Expenses" />

          <SectionCard title="Other Income" items={report.otherIncome} total={report.totalOtherIncome} totalLabel="Total Other Income" />

          <SectionCard title="Other Expenses" items={report.otherExpenses} total={report.totalOtherExpenses} totalLabel="Total Other Expenses" />

          <div className="card px-6 py-4" style={{ backgroundColor: "color-mix(in srgb, var(--color-text) 5%, transparent)" }}>
            <div className="flex justify-between items-center">
              <span className="text-lg font-bold" style={{ color: netColor }}>
                {report.netProfit >= 0 ? "Net Profit" : "Net Loss"}
              </span>
              <span className="text-lg font-bold font-mono" style={{ color: netColor }}>
                {report.netProfit >= 0 ? "" : "("}{fmt(Math.abs(report.netProfit))}{report.netProfit >= 0 ? "" : ")"}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
