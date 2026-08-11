import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, EmptyState } from "../components/index.js";

interface Transaction {
  date: string;
  type: string;
  number: string;
  description: string;
  amount: number;
  balance: number;
}

interface CustomerStatementData {
  customer: { id: string; code: string; name: string; email?: string; phone?: string };
  transactions: Transaction[];
  outstandingBalance: number;
}

interface Customer {
  id: string;
  code: string;
  name: string;
}

function fmt(n: number) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 2 });
}

export function CustomerStatementsPage() {
  const [customerId, setCustomerId] = useState("");

  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => {
      const { data } = await api.get("/customers");
      return data.data as Customer[];
    },
  });

  const { data, isLoading } = useQuery({
    queryKey: ["customer-statement", customerId],
    queryFn: async () => {
      const { data } = await api.get(`/reports/customer-statement?customerId=${customerId}`);
      return data.data as CustomerStatementData;
    },
    enabled: !!customerId,
  });

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="Customer Statements" subtitle="View full transaction history per customer" />

      <div className="flex items-center gap-3">
        <label className="text-sm font-medium" style={{ color: "var(--color-text)" }}>Customer:</label>
        <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}
          className="input max-w-[300px]">
          <option value="">Select a customer...</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
          ))}
        </select>
      </div>

      {!customerId ? (
        <EmptyState title="Select a customer" description="Choose a customer from the dropdown above to view their statement" />
      ) : isLoading ? (
        <div className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</div>
      ) : data ? (
        <div className="space-y-4">
          <div className="card">
            <div className="px-6 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
              <h3 className="text-base font-semibold" style={{ color: "var(--color-text)" }}>{data.customer.name} ({data.customer.code})</h3>
              {data.customer.email && <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>{data.customer.email}</p>}
            </div>
            {data.transactions.length === 0 ? (
              <div className="p-6 text-center text-sm" style={{ color: "var(--color-text-muted)" }}>No transactions</div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b" style={{ borderColor: "var(--color-border)" }}>
                    <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Date</th>
                    <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Type</th>
                    <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Number</th>
                    <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Description</th>
                    <th className="text-right px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Amount</th>
                    <th className="text-right px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {data.transactions.map((t, i) => (
                    <tr key={i} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                      <td className="px-6 py-3 text-sm font-mono" style={{ color: "var(--color-text)" }}>{t.date}</td>
                      <td className="px-6 py-3 text-sm" style={{ color: "var(--color-text)" }}>{t.type}</td>
                      <td className="px-6 py-3 text-sm font-mono" style={{ color: "var(--color-text)" }}>{t.number}</td>
                      <td className="px-6 py-3 text-sm" style={{ color: "var(--color-text-muted)" }}>{t.description}</td>
                      <td className="px-6 py-3 text-sm font-mono text-right" style={{ color: t.amount >= 0 ? "var(--color-text)" : "var(--color-success)" }}>
                        {t.amount >= 0 ? fmt(t.amount) : `(${fmt(Math.abs(t.amount))})`}
                      </td>
                      <td className="px-6 py-3 text-sm font-mono text-right" style={{ color: "var(--color-text)" }}>{fmt(t.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div className="card">
            <div className="px-6 py-4 flex justify-between items-center">
              <span className="text-base font-bold" style={{ color: "var(--color-text)" }}>Outstanding Balance</span>
              <span className="text-base font-mono font-bold" style={{ color: "var(--color-text)" }}>{fmt(data.outstandingBalance)}</span>
            </div>
          </div>
        </div>
      ) : (
        <EmptyState title="Customer not found" />
      )}
    </div>
  );
}
