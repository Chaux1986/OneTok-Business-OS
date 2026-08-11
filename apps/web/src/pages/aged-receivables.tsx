import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, EmptyState } from "../components/index.js";

interface AgingBucket {
  customerId: string;
  customerName: string;
  customerCode: string;
  total: number;
}

interface AgedReceivablesData {
  buckets: Record<string, AgingBucket[]>;
  bucketTotals: Record<string, number>;
  grandTotal: number;
}

const bucketLabels: Record<string, string> = {
  current: "Current",
  "1-30": "1–30 Days",
  "31-60": "31–60 Days",
  "61-90": "61–90 Days",
  over_90: "Over 90 Days",
};

const bucketOrder = ["current", "1-30", "31-60", "61-90", "over_90"];

function fmt(n: number) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2 });
}

export function AgedReceivablesPage() {
  const [asOfDate, setAsOfDate] = useState(new Date().toISOString().split("T")[0]);

  const { data, isLoading } = useQuery({
    queryKey: ["aged-receivables", asOfDate],
    queryFn: async () => {
      const { data } = await api.get(`/reports/aged-receivables?asOfDate=${asOfDate}`);
      return data.data as AgedReceivablesData;
    },
  });

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="Aged Receivables" subtitle="Outstanding customer invoices by age" />

      <div className="flex items-center gap-3">
        <label className="text-sm font-medium" style={{ color: "var(--color-text)" }}>As of date:</label>
        <input type="date" value={asOfDate} onChange={(e) => setAsOfDate(e.target.value)}
          className="input max-w-[200px]" />
      </div>

      {isLoading ? (
        <div className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</div>
      ) : !data || data.grandTotal === 0 ? (
        <EmptyState title="No outstanding invoices" />
      ) : (
        <div className="space-y-6">
          {bucketOrder.map((bucket) => {
            const items = data.buckets[bucket] ?? [];
            if (items.length === 0) return null;
            return (
              <div key={bucket} className="card">
                <div className="px-6 py-4 border-b flex justify-between items-center" style={{ borderColor: "var(--color-border)" }}>
                  <h3 className="text-base font-semibold" style={{ color: "var(--color-text)" }}>{bucketLabels[bucket]}</h3>
                  <span className="text-sm font-mono font-semibold" style={{ color: "var(--color-text)" }}>{fmt(data.bucketTotals[bucket] ?? 0)}</span>
                </div>
                <table className="w-full">
                  <thead>
                    <tr className="border-b" style={{ borderColor: "var(--color-border)" }}>
                      <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Code</th>
                      <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Customer</th>
                      <th className="text-right px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Outstanding</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.customerId} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                        <td className="px-6 py-3 text-sm font-mono" style={{ color: "var(--color-text)" }}>{item.customerCode}</td>
                        <td className="px-6 py-3 text-sm" style={{ color: "var(--color-text)" }}>{item.customerName}</td>
                        <td className="px-6 py-3 text-sm font-mono text-right" style={{ color: "var(--color-text)" }}>{fmt(item.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })}
          <div className="card">
            <div className="px-6 py-4 flex justify-between items-center">
              <span className="text-base font-bold" style={{ color: "var(--color-text)" }}>Total Outstanding</span>
              <span className="text-base font-mono font-bold" style={{ color: "var(--color-text)" }}>{fmt(data.grandTotal)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
