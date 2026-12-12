import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../lib/api.js";
import { PageHeaderV2 } from "../components/index.js";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";

interface SalesData {
  totalRevenue: number;
  invoiceCount: number;
  quoteConversionRate: number;
  revenueByStatus: { status: string; value: number }[];
  customerRevenue: { customerId: string; revenue: number }[];
}
interface Customer { id: string; name: string; }

const BAR_COLORS: Record<string, string> = { paid: "#22C55E", posted: "#3B82F6", overdue: "#EF4444", draft: "#94A3B8", cancelled: "#64748B", partial: "#F59E0B" };
function fmt(n: number) { return `PGK ${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`; }

export function SalesDashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard", "sales"],
    queryFn: async () => { const { data } = await api.get("/dashboard/sales"); return (data.data ?? data) as SalesData; },
  });
  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => { const { data } = await api.get("/customers"); return (data.data ?? []) as Customer[]; },
  });

  const nameById = useMemo(() => { const m = new Map<string, string>(); for (const c of customers) m.set(c.id, c.name); return m; }, [customers]);

  if (isLoading) return <div className="space-y-6"><PageHeaderV2 title="Sales Dashboard" subtitle="Revenue, invoices and conversion metrics" /><div className="rounded-2xl border bg-white p-8 text-sm text-slate-500" style={{ borderColor: "var(--color-border)" }}>Loading sales data...</div></div>;
  if (error || !data) return <div className="space-y-6"><PageHeaderV2 title="Sales Dashboard" subtitle="Revenue, invoices and conversion metrics" /><div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">Could not load sales dashboard. Please refresh or check your permissions.</div></div>;

  const avg = (data.invoiceCount || 0) > 0 ? Number(data.totalRevenue || 0) / data.invoiceCount : 0;
  const statCards = [
    { label: "Total Revenue", value: fmt(data.totalRevenue), note: "All sales invoices", color: "text-emerald-600", bg: "bg-emerald-50" },
    { label: "Invoices", value: String(data.invoiceCount || 0), note: "Total count", color: "text-blue-600", bg: "bg-blue-50" },
    { label: "Average Invoice", value: fmt(avg), note: "Revenue / invoice", color: "text-violet-600", bg: "bg-violet-50" },
    { label: "Quote Conversion", value: `${(data.quoteConversionRate || 0).toFixed(1)}%`, note: "Quotes accepted", color: "text-amber-600", bg: "bg-amber-50" },
  ];

  const revenueBarData = (data.revenueByStatus || []).map((r) => ({ ...r, label: r.status.charAt(0).toUpperCase() + r.status.slice(1), fill: BAR_COLORS[r.status] || "#64748B" }));
  const topCustomers = (data.customerRevenue || []).map((c) => ({ ...c, name: nameById.get(c.customerId) || `Customer ${c.customerId.slice(0, 8)}` }));
  const maxRevenue = Math.max(...topCustomers.map((c) => Number(c.revenue || 0)), 1);

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="Sales Dashboard" subtitle="Revenue, invoices and conversion metrics" />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className="rounded-2xl border bg-white p-5" style={{ borderColor: "var(--color-border)" }}>
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-slate-500">{card.label}</p>
              <span className={`text-[11px] font-medium px-2 py-1 rounded-full ${card.bg} ${card.color}`}>{card.note}</span>
            </div>
            <p className="text-2xl font-semibold tracking-tight text-slate-900">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border bg-white p-5" style={{ borderColor: "var(--color-border)" }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Revenue by status</h3>
              <p className="text-xs text-slate-500 mt-0.5">Invoice value by workflow status</p>
            </div>
          </div>
          {revenueBarData.length === 0 ? (
            <div className="h-72 flex items-center justify-center text-sm text-slate-400">No sales data yet</div>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueBarData} layout="vertical" margin={{ left: 10, right: 20 }}>
                  <CartesianGrid strokeDasharray="4 4" stroke="#E5E7EB" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: "#64748B" }} axisLine={false} tickLine={false} tickFormatter={(v) => `PGK ${(v / 1000).toFixed(0)}k`} />
                  <YAxis type="category" dataKey="label" tick={{ fontSize: 12, fill: "#475569" }} axisLine={false} tickLine={false} width={70} />
                  <Tooltip formatter={(value: any) => [fmt(Number(value)), "Revenue"]} contentStyle={{ borderRadius: 10, border: "1px solid #E5E7EB" }} cursor={{ fill: "#F8FAFC" }} />
                  <Bar dataKey="value" radius={[0, 8, 8, 0]} maxBarSize={34}>
                    {revenueBarData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl border bg-white overflow-hidden" style={{ borderColor: "var(--color-border)" }}>
          <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: "var(--color-border)" }}>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Top customers</h3>
              <p className="text-xs text-slate-500 mt-0.5">By invoice revenue</p>
            </div>
            <Link to="/customers" className="text-xs font-medium text-blue-600 hover:text-blue-700">View customers</Link>
          </div>
          <div className="divide-y" style={{ borderColor: "var(--color-border-light)" }}>
            {topCustomers.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-slate-400">No customer revenue yet</p>
            ) : topCustomers.map((c, i) => (
              <div key={c.customerId || i} className="px-5 py-3.5">
                <div className="flex items-center justify-between gap-4 mb-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-[11px] font-semibold flex-shrink-0">{i + 1}</span>
                    <span className="text-sm font-medium text-slate-900 truncate">{c.name}</span>
                  </div>
                  <span className="text-sm font-semibold text-slate-900 font-mono">{fmt(Number(c.revenue || 0))}</span>
                </div>
                <div className="ml-9 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-400" style={{ width: `${Math.max(6, (Number(c.revenue || 0) / maxRevenue) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
