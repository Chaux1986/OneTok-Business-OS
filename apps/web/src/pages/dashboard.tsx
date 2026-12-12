import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../lib/api.js";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";
import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { sumDecimal } from "../lib/money.js";

interface Invoice { id: string; total: string | number; status: string; date: string; number: string; customerId: string; }
interface Account { type: string; }
interface JournalEntry { id: string; description: string; date: string; total: string | number; }
interface Customer { id: string; name: string; isActive: boolean; }
interface Product { id: string; name: string; stock: string | number; sellPrice?: string | number; buyPrice?: string | number; }

const PIE_COLORS = ["#3B82F6", "#22C55E", "#A78BFA", "#F59E0B", "#F43F5E"];

function useCountUp(value: number, duration = 900) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const from = 0;
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(from + (value - from) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return display;
}

function Spark({ data, color, w = 96, h = 36 }: { data: number[]; color: string; w?: number; h?: number }) {
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const pts = data.map((v, i) => `${(i / Math.max(data.length - 1, 1)) * w},${h - ((v - min) / range) * (h - 4) - 2}`).join(" ");
  const last = data[data.length - 1] ?? 0;
  const prev = data[data.length - 2] ?? last;
  const up = last >= prev;
  return (
    <svg width={w} height={h} className="overflow-visible">
      <defs>
        <linearGradient id={`sg-${color.replace('#','')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`0,${h} ${pts} ${w},${h}`} fill={`url(#sg-${color.replace('#','')})`} />
      <polyline fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={pts} />
      <circle cx={w} cy={h - ((last - min) / range) * (h - 4) - 2} r="2.5" fill={color} />
      {up && <circle cx={w} cy={h - ((last - min) / range) * (h - 4) - 2} r="5" fill={color} opacity="0.18" className="anim-float" />}
    </svg>
  );
}

function pctDelta(data: number[]) {
  if (data.length < 2) return 0;
  const prev = data[data.length - 2] || 1;
  return ((data[data.length - 1] - prev) / Math.abs(prev)) * 100;
}

export function DashboardPage() {
  const [range, setRange] = useState<"7d" | "30d" | "90d" | "1y">("30d");
  const [metric, setMetric] = useState<"revenue" | "expenses" | "profit">("revenue");

  const { data: accounts = [] } = useQuery({ queryKey: ["accounts"], queryFn: async () => { const { data } = await api.get("/accounts"); return data.data ?? []; } });
  const { data: customers = [] } = useQuery({ queryKey: ["customers"], queryFn: async () => { const { data } = await api.get("/customers"); return data.data ?? []; } });
  const { data: invoices = [] } = useQuery({ queryKey: ["invoices"], queryFn: async () => { const { data } = await api.get("/invoices"); return data.data ?? []; } });
  const { data: products = [] } = useQuery({ queryKey: ["products"], queryFn: async () => { const { data } = await api.get("/products"); return data.data ?? []; } });
  const { data: employees = [] } = useQuery({ queryKey: ["employees"], queryFn: async () => { const { data } = await api.get("/employees"); return data.data ?? []; } });
  const { data: recentJournal = [] } = useQuery({ queryKey: ["journal", "recent"], queryFn: async () => { const { data } = await api.get("/journal-entries?limit=8"); return data.data ?? []; } });

  const totalRevenue = useMemo(() => Number(sumDecimal(invoices.map((i: Invoice) => i.total))), [invoices]);
  const postedRevenue = useMemo(() => Number(sumDecimal(invoices.filter((i: Invoice) => i.status === "posted" || i.status === "paid").map((i: Invoice) => i.total))), [invoices]);
  const activeCustomers = useMemo(() => customers.filter((c: Customer) => c.isActive).length, [customers]);
  const totalStock = useMemo(() => products.reduce((sum: number, p: Product) => sum + Number(p.stock || 0), 0), [products]);
  const inventoryValue = useMemo(() => products.reduce((sum: number, p: Product) => sum + Number(p.stock || 0) * Number(p.sellPrice || p.buyPrice || 0), 0), [products]);
  const draftInvoices = useMemo(() => invoices.filter((i: Invoice) => i.status === "draft").length, [invoices]);

  const series = [
    { month: "Jan", revenue: 42000, expenses: 28000, profit: 14000 },
    { month: "Feb", revenue: 48000, expenses: 31000, profit: 17000 },
    { month: "Mar", revenue: 53000, expenses: 33000, profit: 20000 },
    { month: "Apr", revenue: 49000, expenses: 30000, profit: 19000 },
    { month: "May", revenue: 56000, expenses: 35000, profit: 21000 },
    { month: "Jun", revenue: 62000, expenses: 38000, profit: 24000 },
    { month: "Jul", revenue: 58000, expenses: 36000, profit: 22000 },
    { month: "Aug", revenue: 64000, expenses: 39000, profit: 25000 },
    { month: "Sep", revenue: 71000, expenses: 42000, profit: 29000 },
    { month: "Oct", revenue: 68000, expenses: 40000, profit: 28000 },
    { month: "Nov", revenue: 75000, expenses: 44000, profit: 31000 },
    { month: "Dec", revenue: 82000, expenses: 47000, profit: 35000 },
  ];
  const chartData = useMemo(() => {
    if (range === "7d") return series.slice(-2);
    if (range === "90d") return series.slice(-6);
    if (range === "1y") return series;
    return series.slice(-4);
  }, [range]);

  const metricColor = metric === "revenue" ? "#22C55E" : metric === "expenses" ? "#F43F5E" : "#3B82F6";
  const metricValues = chartData.map((d) => d[metric]);
  const metricDelta = pctDelta(metricValues);
  const portfolioValue = postedRevenue || totalRevenue;
  const animatedPortfolio = useCountUp(portfolioValue);

  const holdings = [
    { symbol: "REV", name: "Revenue", value: totalRevenue, change: pctDelta(series.map(s=>s.revenue)), color: "#22C55E", data: series.map(s=>s.revenue), note: `${invoices.length} invoices` },
    { symbol: "AR", name: "Posted / Receivable", value: postedRevenue, change: 8.4, color: "#3B82F6", data: series.map(s=>s.revenue*0.82), note: `${invoices.filter((i:Invoice)=>i.status==='posted'||i.status==='paid').length} posted` },
    { symbol: "INV", name: "Inventory Value", value: inventoryValue, change: 3.2, color: "#F59E0B", data: [12,14,13,16,15,18,17,20,19,22,21,Math.max(24, inventoryValue/1000||24)], note: `${products.length} items / ${Math.round(totalStock)} units` },
    { symbol: "CUS", name: "Customer Base", value: activeCustomers, change: 5.1, color: "#A78BFA", data: [8,11,9,14,12,16,15,18,17,20,19,Math.max(activeCustomers, 20)], note: `${customers.length} total`, isCount: true },
    { symbol: "OPS", name: "Team / Operations", value: employees.length, change: 1.0, color: "#06B6D4", data: [4,6,5,8,7,9,8,10,9,11,10,Math.max(employees.length, 11)], note: "active employees", isCount: true },
  ];

  const ticker = [
    { label: "Portfolio", value: `PGK ${portfolioValue.toLocaleString()}`, up: true },
    { label: "Revenue", value: `PGK ${totalRevenue.toLocaleString()}`, up: true },
    { label: "Posted", value: `PGK ${postedRevenue.toLocaleString()}`, up: true },
    { label: "Invoices", value: String(invoices.length), up: draftInvoices === 0 },
    { label: "Drafts", value: String(draftInvoices), up: draftInvoices === 0 },
    { label: "Customers", value: String(activeCustomers), up: true },
    { label: "Inventory", value: `${Math.round(totalStock)} units`, up: true },
  ];

  const allocation = [
    { name: "Assets", value: accounts.filter((a: Account) => a.type === "asset").length },
    { name: "Liabilities", value: accounts.filter((a: Account) => a.type === "liability").length },
    { name: "Equity", value: accounts.filter((a: Account) => a.type === "equity").length },
    { name: "Income", value: accounts.filter((a: Account) => a.type === "income").length },
    { name: "Expenses", value: accounts.filter((a: Account) => a.type === "expense").length },
  ].filter((x) => x.value > 0);
  const allocTotal = allocation.reduce((s, a) => s + a.value, 0) || 1;

  const topInvoices = useMemo(() => {
    return [...invoices]
      .sort((a: Invoice, b: Invoice) => Number(b.total || 0) - Number(a.total || 0))
      .slice(0, 6)
      .map((i: Invoice) => ({
        ...i,
        customerName: (customers as Customer[]).find((c: Customer) => c.id === i.customerId)?.name || "Unknown customer",
      }));
  }, [invoices, customers]);

  const maxHolding = Math.max(...holdings.map(h => h.value || 1), 1);

  return (
    <div className="space-y-5">
      {/* Ticker */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-950 text-white">
        <div className="absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-slate-950 to-transparent z-10 pointer-events-none" />
        <div className="absolute inset-y-0 right-0 w-20 bg-gradient-to-l from-slate-950 to-transparent z-10 pointer-events-none" />
        <div className="flex items-center gap-8 px-6 py-3 anim-marquee whitespace-nowrap" style={{ width: "max-content" }}>
          {[...ticker, ...ticker].map((t, i) => (
            <div key={`${t.label}-${i}`} className="flex items-center gap-2 text-sm">
              <span className="text-slate-400">{t.label}</span>
              <span className="font-semibold text-white">{t.value}</span>
              <span className={`text-xs ${t.up ? "text-emerald-400" : "text-rose-400"}`}>{t.up ? "▲" : "▼"}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Hero + allocation */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0B1220] p-6 sm:p-7 text-white anim-enter anim-glow">
          <div className="absolute inset-0 opacity-50" style={{ backgroundImage: "radial-gradient(circle at 15% 20%, rgba(59,130,246,.35), transparent 35%), radial-gradient(circle at 85% 25%, rgba(34,197,94,.25), transparent 30%), radial-gradient(circle at 60% 90%, rgba(167,139,250,.2), transparent 35%)" }} />
          <div className="absolute inset-0" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.03) 1px, transparent 1px)", backgroundSize: "36px 36px" }} />
          <div className="relative">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/20 text-emerald-300 text-xs font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Live portfolio
                  </span>
                  <span className="text-xs text-slate-400">{format(new Date(), "dd MMM yyyy, HH:mm")}</span>
                </div>
                <p className="text-sm text-slate-400 mb-1">Total portfolio value</p>
                <div className="flex items-end gap-3 flex-wrap">
                  <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight">
                    <span className="text-slate-400 text-2xl sm:text-3xl mr-2">PGK</span>
                    {Math.round(animatedPortfolio).toLocaleString()}
                  </h1>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-sm font-medium ${metricDelta >= 0 ? "bg-emerald-500/10 text-emerald-300 border border-emerald-400/20" : "bg-rose-500/10 text-rose-300 border border-rose-400/20"}`}>
                    {metricDelta >= 0 ? "▲" : "▼"} {Math.abs(metricDelta).toFixed(1)}%
                    <span className="text-slate-400 font-normal">this period</span>
                  </span>
                </div>
                <p className="mt-3 text-sm text-slate-400 max-w-xl">Your business performance snapshot across revenue, receivables, inventory, and operations.</p>
              </div>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/10">
                {(["7d","30d","90d","1y"] as const).map((r) => (
                  <button key={r} onClick={() => setRange(r)} className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${range===r ? "bg-white text-slate-900" : "text-slate-300 hover:text-white hover:bg-white/5"}`}>{r}</button>
                ))}
              </div>
            </div>

            <div className="mt-6 h-56 sm:h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="heroGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={metricColor} stopOpacity="0.35" />
                      <stop offset="100%" stopColor={metricColor} stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "#94A3B8" }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: "1px solid rgba(255,255,255,0.1)", backgroundColor: "#0F172A", color: "#F8FAFC" }}
                    formatter={(value: any) => [`PGK ${Number(value).toLocaleString()}`, metric.charAt(0).toUpperCase()+metric.slice(1)]}
                  />
                  <Area type="monotone" dataKey={metric} stroke={metricColor} strokeWidth={2.5} fill="url(#heroGrad)" dot={false} activeDot={{ r: 5, fill: metricColor, stroke: "#0B1220", strokeWidth: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {(["revenue","expenses","profit"] as const).map((m) => (
                <button key={m} onClick={() => setMetric(m)} className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${metric===m ? "bg-white/10 border-white/20 text-white" : "border-transparent text-slate-400 hover:text-white hover:bg-white/5"}`}>
                  <span className="inline-block w-1.5 h-1.5 rounded-full mr-2 align-middle" style={{ backgroundColor: m==='revenue' ? '#22C55E' : m==='expenses' ? '#F43F5E' : '#3B82F6' }} />
                  {m.charAt(0).toUpperCase()+m.slice(1)}
                </button>
              ))}
              <div className="ml-auto flex items-center gap-4 text-xs text-slate-400">
                <span>High: <span className="text-slate-200 font-medium">PGK {Math.max(...metricValues,0).toLocaleString()}</span></span>
                <span>Low: <span className="text-slate-200 font-medium">PGK {Math.min(...metricValues,0).toLocaleString()}</span></span>
              </div>
            </div>
          </div>
        </div>

        {/* Allocation / summary */}
        <div className="rounded-2xl border bg-white p-6 anim-enter-d1" style={{ borderColor: "var(--color-border)" }}>
          <div className="flex items-center justify-between mb-1">
            <div>
              <h3 className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>Allocation</h3>
              <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>Account mix by type</p>
            </div>
            <span className="text-xs px-2 py-1 rounded-md bg-slate-100 text-slate-600">{accounts.length} accounts</span>
          </div>
          <div className="h-52 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={allocation.length ? allocation : [{name:'No data', value:1}]} cx="50%" cy="50%" innerRadius={58} outerRadius={82} paddingAngle={4} dataKey="value" stroke="none">
                  {(allocation.length ? allocation : [{name:'No data', value:1}]).map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #E5E7EB", backgroundColor: "#fff" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2.5 mt-1">
            {allocation.map((a, i) => (
              <div key={a.name} className="flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                <span className="text-sm text-slate-600 flex-1">{a.name}</span>
                <span className="text-xs text-slate-400">{Math.round((a.value/allocTotal)*100)}%</span>
                <span className="text-sm font-medium text-slate-800 w-8 text-right">{a.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Asset cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {holdings.map((h, idx) => (
          <div key={h.symbol} className={`rounded-2xl border bg-white p-4 hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 anim-enter`} style={{ borderColor: "var(--color-border)", animationDelay: `${idx * 40}ms` }}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold" style={{ backgroundColor: `${h.color}18`, color: h.color }}>{h.symbol.slice(0,2)}</div>
                <div>
                  <p className="text-xs font-semibold tracking-wide" style={{ color: "var(--color-text-muted)" }}>{h.symbol}</p>
                  <p className="text-sm font-medium text-slate-800 leading-tight">{h.name}</p>
                </div>
              </div>
              <span className={`text-xs font-medium px-1.5 py-0.5 rounded-md ${h.change >= 0 ? "text-emerald-700 bg-emerald-50" : "text-rose-700 bg-rose-50"}`}>
                {h.change >= 0 ? "+" : ""}{h.change.toFixed(1)}%
              </span>
            </div>
            <div className="mt-4 flex items-end justify-between gap-2">
              <div>
                <p className="text-xl font-semibold tracking-tight text-slate-900">
                  {h.isCount ? Math.round(h.value).toLocaleString() : `PGK ${Math.round(h.value).toLocaleString()}`}
                </p>
                <p className="text-xs text-slate-500 mt-1">{h.note}</p>
              </div>
              <Spark data={h.data} color={h.color} />
            </div>
          </div>
        ))}
      </div>

      {/* Holdings table + activity */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 rounded-2xl border bg-white overflow-hidden anim-enter-d2" style={{ borderColor: "var(--color-border)" }}>
          <div className="px-5 py-4 border-b flex items-center justify-between gap-4" style={{ borderColor: "var(--color-border)" }}>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Top holdings</h3>
              <p className="text-xs text-slate-500 mt-0.5">Largest invoices by value</p>
            </div>
            <Link to="/invoices" className="text-xs font-medium text-blue-600 hover:text-blue-700 px-3 py-1.5 rounded-lg bg-blue-50">View all</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b" style={{ borderColor: "var(--color-border)" }}>
                  <th className="px-5 py-3 font-medium">Asset</th>
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-5 py-3 font-medium">Value</th>
                  <th className="px-5 py-3 font-medium">Allocation</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {topInvoices.length === 0 ? (
                  <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-400">No invoices yet</td></tr>
                ) : topInvoices.map((inv: any) => {
                  const val = Number(inv.total || 0);
                  const share = Math.max(6, (val / (maxHolding || 1)) * 100);
                  const statusColor = inv.status === 'paid' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : inv.status === 'posted' ? 'bg-blue-50 text-blue-700 border-blue-200' : inv.status === 'overdue' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-slate-100 text-slate-600 border-slate-200';
                  return (
                    <tr key={inv.id} className="border-b last:border-b-0 hover:bg-slate-50/70 transition-colors" style={{ borderColor: "var(--color-border-light)" }}>
                      <td className="px-5 py-3.5">
                        <Link to={`/invoices/${inv.id}`} className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center text-[10px] font-bold">PGK</div>
                          <div>
                            <p className="font-medium text-slate-900">{inv.number}</p>
                            <p className="text-xs text-slate-500">{inv.date ? format(new Date(inv.date), "dd MMM yyyy") : "—"}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{inv.customerName}</td>
                      <td className="px-5 py-3.5 font-medium text-slate-900 font-mono">PGK {val.toLocaleString()}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3 min-w-[140px]">
                          <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-400" style={{ width: `${share}%` }} />
                          </div>
                          <span className="text-xs text-slate-500 w-8">{Math.round((val/(totalRevenue||1))*100)}%</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium border ${statusColor}`}>{inv.status}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border bg-white overflow-hidden anim-enter-d3" style={{ borderColor: "var(--color-border)" }}>
          <div className="px-5 py-4 border-b flex items-center justify-between" style={{ borderColor: "var(--color-border)" }}>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Recent activity</h3>
              <p className="text-xs text-slate-500 mt-0.5">Latest ledger movements</p>
            </div>
            <Link to="/journal" className="text-xs font-medium text-slate-600 hover:text-slate-900">See all</Link>
          </div>
          <div className="divide-y" style={{ borderColor: "var(--color-border-light)" }}>
            {recentJournal.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-slate-400">No activity yet</p>
            ) : recentJournal.slice(0, 7).map((entry: JournalEntry, i: number) => {
              const amount = Number(entry.total || 0);
              const positive = i % 2 === 0;
              return (
                <div key={entry.id} className="px-5 py-3.5 flex items-center gap-3 hover:bg-slate-50/70 transition-colors">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${positive ? "bg-emerald-50 text-emerald-600" : "bg-blue-50 text-blue-600"}`}>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                      {positive
                        ? <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25" />
                        : <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 4.5l-15 15m0 0h11.25m-11.25 0V8.25" />}
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-800 truncate">{entry.description || "Journal entry"}</p>
                    <p className="text-xs text-slate-500">{entry.date ? format(new Date(entry.date), "dd MMM, HH:mm") : "—"}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-semibold font-mono ${positive ? "text-emerald-600" : "text-slate-800"}`}>{positive ? "+" : ""}PGK {amount.toLocaleString()}</p>
                    <p className="text-[11px] text-slate-400"> settled</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="rounded-2xl border bg-white p-5" style={{ borderColor: "var(--color-border)" }}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Quick actions</h3>
            <p className="text-xs text-slate-500 mt-0.5">Move fast on common tasks</p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: "New invoice", desc: "Bill a customer", href: "/invoices", icon: "M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" },
            { label: "Journal entry", desc: "Record transaction", href: "/journal", icon: "M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" },
            { label: "Add customer", desc: "Grow your book", href: "/customers", icon: "M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" },
            { label: "Sales order", desc: "Create order", href: "/sales-orders", icon: "M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" },
            { label: "Products", desc: "Manage inventory", href: "/products", icon: "M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" },
            { label: "Pay runs", desc: "Run payroll", href: "/pay-runs", icon: "M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" },
          ].map((a) => (
            <Link key={a.href} to={a.href} className="group rounded-xl border p-4 hover:border-blue-200 hover:bg-blue-50/30 transition-all duration-200" style={{ borderColor: "var(--color-border)" }}>
              <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center mb-3 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <svg className="w-4.5 h-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d={a.icon} /></svg>
              </div>
              <p className="text-sm font-medium text-slate-900">{a.label}</p>
              <p className="text-xs text-slate-500 mt-0.5">{a.desc}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
