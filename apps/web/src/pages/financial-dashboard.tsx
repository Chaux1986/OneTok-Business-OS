import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2 } from "../components/index.js";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

interface FinancialData {
  totalRevenue: number;
  totalPaid: number;
  totalOverdue: number;
  totalExpenses: number;
  totalUnpaid: number;
  accounts: { id: string; code: string; name: string; type: string }[];
}

const PIE_COLORS = ["#22C55E", "#F59E0B", "#3B82F6"];
const TYPE_COLORS: Record<string, string> = { asset: "bg-blue-50 text-blue-700 border-blue-200", liability: "bg-amber-50 text-amber-700 border-amber-200", equity: "bg-violet-50 text-violet-700 border-violet-200", income: "bg-emerald-50 text-emerald-700 border-emerald-200", expense: "bg-rose-50 text-rose-700 border-rose-200", cogs: "bg-orange-50 text-orange-700 border-orange-200" };
function fmt(n: number) { return `PGK ${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`; }

export function FinancialDashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard", "financial"],
    queryFn: async () => { const { data } = await api.get("/dashboard/financial"); return (data.data ?? data) as FinancialData; },
  });

  if (isLoading) return <div className="space-y-6"><PageHeaderV2 title="Financial Dashboard" subtitle="Revenue, expenses and account overview" /><div className="rounded-2xl border bg-white p-8 text-sm text-slate-500" style={{ borderColor: "var(--color-border)" }}>Loading financial data...</div></div>;
  if (error || !data) return <div className="space-y-6"><PageHeaderV2 title="Financial Dashboard" subtitle="Revenue, expenses and account overview" /><div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">Could not load financial dashboard. Please refresh or check your permissions.</div></div>;

  const revenueUnpaid = Math.max(0, Number(data.totalRevenue || 0) - Number(data.totalPaid || 0) - Number(data.totalOverdue || 0));
  const net = Number(data.totalRevenue || 0) - Number(data.totalExpenses || 0);
  const revenuePieData = [
    { name: "Paid", value: Number(data.totalPaid || 0) },
    { name: "Overdue", value: Number(data.totalOverdue || 0) },
    { name: "Unpaid", value: revenueUnpaid },
  ].filter((d) => d.value > 0);
  const pieData = revenuePieData.length ? revenuePieData : [{ name: "No revenue yet", value: 1 }];
  const expensePie = [
    { name: "Paid/Settled", value: Math.max(0, Number(data.totalExpenses || 0) - Number(data.totalUnpaid || 0)) },
    { name: "Unpaid", value: Number(data.totalUnpaid || 0) },
  ].filter((d) => d.value > 0);
  const expensePieData = expensePie.length ? expensePie : [{ name: "No expenses yet", value: 1 }];

  const summaryCards = [
    { label: "Total Revenue", value: fmt(data.totalRevenue), note: "All invoices", color: "text-emerald-600", bg: "bg-emerald-50" },
    { label: "Total Expenses", value: fmt(data.totalExpenses), note: "All bills", color: "text-rose-600", bg: "bg-rose-50" },
    { label: "Net Position", value: fmt(net), note: net >= 0 ? "Profit" : "Loss", color: net >= 0 ? "text-emerald-600" : "text-rose-600", bg: net >= 0 ? "bg-emerald-50" : "bg-rose-50" },
    { label: "Outstanding", value: fmt(revenueUnpaid + Number(data.totalUnpaid || 0)), note: "Unpaid AR + AP", color: "text-amber-600", bg: "bg-amber-50" },
  ];

  const grouped = (data.accounts || []).reduce<Record<string, typeof data.accounts>>((acc, a) => { (acc[a.type] ||= []).push(a); return acc; }, {});

  return (
    <div className="space-y-6">
      <PageHeaderV2 title="Financial Dashboard" subtitle="Revenue, expenses and account overview" />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {summaryCards.map((card) => (
          <div key={card.label} className="rounded-2xl border bg-white p-5" style={{ borderColor: "var(--color-border)" }}>
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-slate-500">{card.label}</p>
              <span className={`text-[11px] font-medium px-2 py-1 rounded-full ${card.bg} ${card.color}`}>{card.note}</span>
            </div>
            <p className="text-2xl font-semibold tracking-tight text-slate-900">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="rounded-2xl border bg-white p-5" style={{ borderColor: "var(--color-border)" }}>
          <h3 className="text-sm font-semibold text-slate-900">Revenue status</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-2">Paid vs overdue vs unpaid</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value" stroke="none">
                  {pieData.map((_, i) => <Cell key={i} fill={revenuePieData.length ? PIE_COLORS[i % PIE_COLORS.length] : "#E5E7EB"} />)}
                </Pie>
                <Tooltip formatter={(value: any, name: any) => [fmt(Number(value)), name]} contentStyle={{ borderRadius: 10, border: "1px solid #E5E7EB" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2">
            {[{name:"Paid",value:Number(data.totalPaid||0),color:PIE_COLORS[0]},{name:"Overdue",value:Number(data.totalOverdue||0),color:PIE_COLORS[1]},{name:"Unpaid",value:revenueUnpaid,color:PIE_COLORS[2]}].map(r => (
              <div key={r.name} className="flex items-center justify-between text-sm"><div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{backgroundColor:r.color}} /><span className="text-slate-600">{r.name}</span></div><span className="font-medium text-slate-900">{fmt(r.value)}</span></div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border bg-white p-5" style={{ borderColor: "var(--color-border)" }}>
          <h3 className="text-sm font-semibold text-slate-900">Expense status</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-2">Bills paid vs unpaid</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={expensePieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value" stroke="none">
                  {expensePieData.map((_, i) => <Cell key={i} fill={expensePie.length ? ["#64748B", "#F43F5E"][i] : "#E5E7EB"} />)}
                </Pie>
                <Tooltip formatter={(value: any, name: any) => [fmt(Number(value)), name]} contentStyle={{ borderRadius: 10, border: "1px solid #E5E7EB" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2">
            {[{name:"Paid/Settled",value:Math.max(0,Number(data.totalExpenses||0)-Number(data.totalUnpaid||0)),color:"#64748B"},{name:"Unpaid bills",value:Number(data.totalUnpaid||0),color:"#F43F5E"}].map(r => (
              <div key={r.name} className="flex items-center justify-between text-sm"><div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{backgroundColor:r.color}} /><span className="text-slate-600">{r.name}</span></div><span className="font-medium text-slate-900">{fmt(r.value)}</span></div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border bg-white p-5" style={{ borderColor: "var(--color-border)" }}>
          <h3 className="text-sm font-semibold text-slate-900">Quick summary</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Key financial signals</p>
          <div className="space-y-4">
            {[
              { label: "Collection rate", value: data.totalRevenue > 0 ? `${Math.round((Number(data.totalPaid||0)/Number(data.totalRevenue||1))*100)}%` : "0%", bar: data.totalRevenue > 0 ? (Number(data.totalPaid||0)/Number(data.totalRevenue||1))*100 : 0, color: "bg-emerald-500" },
              { label: "Overdue share", value: data.totalRevenue > 0 ? `${Math.round((Number(data.totalOverdue||0)/Number(data.totalRevenue||1))*100)}%` : "0%", bar: data.totalRevenue > 0 ? (Number(data.totalOverdue||0)/Number(data.totalRevenue||1))*100 : 0, color: "bg-amber-500" },
              { label: "Expense coverage", value: data.totalRevenue > 0 ? `${Math.round((Number(data.totalExpenses||0)/Number(data.totalRevenue||1))*100)}%` : "0%", bar: data.totalRevenue > 0 ? Math.min((Number(data.totalExpenses||0)/Number(data.totalRevenue||1))*100,100) : 0, color: "bg-blue-500" },
            ].map((m) => (
              <div key={m.label}>
                <div className="flex items-center justify-between text-sm mb-1.5"><span className="text-slate-600">{m.label}</span><span className="font-medium text-slate-900">{m.value}</span></div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className={`h-full rounded-full ${m.color}`} style={{ width: `${Math.min(Math.max(m.bar,0),100)}%` }} /></div>
              </div>
            ))}
          </div>
          <div className="mt-6 p-4 rounded-xl bg-slate-50 border border-slate-100">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1">Net position</p>
            <p className={`text-xl font-semibold ${net >= 0 ? "text-emerald-600" : "text-rose-600"}`}>{fmt(net)}</p>
            <p className="text-xs text-slate-500 mt-1">{net >= 0 ? "Revenue exceeds expenses." : "Expenses exceed revenue."}</p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border bg-white overflow-hidden" style={{ borderColor: "var(--color-border)" }}>
        <div className="px-5 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
          <h3 className="text-sm font-semibold text-slate-900">Chart of accounts</h3>
          <p className="text-xs text-slate-500 mt-0.5">{(data.accounts || []).length} accounts</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-slate-500 border-b bg-slate-50/60" style={{ borderColor: "var(--color-border)" }}><th className="px-5 py-3 font-medium">Code</th><th className="px-5 py-3 font-medium">Name</th><th className="px-5 py-3 font-medium">Type</th></tr></thead>
            <tbody>
              {(data.accounts || []).length === 0 ? (
                <tr><td colSpan={3} className="px-5 py-10 text-center text-slate-400">No accounts found</td></tr>
              ) : (data.accounts || []).map((a) => (
                <tr key={a.id || a.code} className="border-b last:border-b-0 hover:bg-slate-50/50" style={{ borderColor: "var(--color-border-light)" }}>
                  <td className="px-5 py-3 font-mono text-slate-700">{a.code}</td>
                  <td className="px-5 py-3 text-slate-900 font-medium">{a.name}</td>
                  <td className="px-5 py-3"><span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium border ${TYPE_COLORS[a.type] || "bg-slate-100 text-slate-600 border-slate-200"}`}>{a.type}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

