import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../lib/api.js";
import { AdvancedDataTable } from "../components/index.js";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area,
} from "recharts";
import { useState, useMemo } from "react";
import { format } from "date-fns";
import type { ColumnDef } from "@tanstack/react-table";
import { sumDecimal } from "../lib/money.js";

interface Invoice { id: string; total: string | number; status: string; date: string; number: string; customerId: string; }
interface Account { code: string; balance: string | number; type: string; }
interface JournalEntry { id: string; description: string; date: string; total: string | number; }
interface Customer { id: string; name: string; isActive: boolean; }
interface Product { id: string; name: string; stock: string | number; }

const COLORS = ["#2F7D43", "#D4A934", "#8B4513", "#24130A", "#CC7722", "#4A6FD4"];
const PIE_COLORS = ["#2F7D43", "#D4A934", "#8B4513", "#24130A", "#CC7722", "#6B7280"];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function DiamondIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="currentColor">
      <path d="M10 2 L18 10 L10 18 L2 10 Z" />
    </svg>
  );
}

const QUICK_ACTIONS = [
  { label: "Journal Entry", href: "/journal", icon: "📒", desc: "Record a transaction", color: "from-[#2F7D43]/10", hotkey: "G J" },
  { label: "New Invoice", href: "/invoices", icon: "📋", desc: "Bill a customer", color: "from-[#D4A934]/10", hotkey: "G I" },
  { label: "New Customer", href: "/customers", icon: "🤝", desc: "Add a customer", color: "from-[#2F7D43]/10", hotkey: "G C" },
  { label: "Pay Run", href: "/pay-runs", icon: "💰", desc: "Process payroll", color: "from-[#8B4513]/10", hotkey: "G Y" },
  { label: "Sales Order", href: "/sales-orders", icon: "📦", desc: "Create order", color: "from-[#CC7722]/10", hotkey: "G O" },
];

function Sparkline({ data, color }: { data: number[]; color: string }) {
  const w = 80;
  const h = 28;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const points = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * h}`).join(" ");
  return (
    <svg width={w} height={h} className="flex-shrink-0">
      <polyline fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" points={points} />
    </svg>
  );
}

export function DashboardPage() {
  const [period, setPeriod] = useState("30d");
  const [chartMetric, setChartMetric] = useState<"revenue" | "expenses" | "profit">("revenue");

  const { data: accounts = [] } = useQuery({
    queryKey: ["accounts"],
    queryFn: async () => { const { data } = await api.get("/accounts"); return data.data ?? []; },
  });
  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => { const { data } = await api.get("/customers"); return data.data ?? []; },
  });
  const { data: invoices = [] } = useQuery({
    queryKey: ["invoices"],
    queryFn: async () => { const { data } = await api.get("/invoices"); return data.data ?? []; },
  });
  const { data: suppliers = [] } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => { const { data } = await api.get("/suppliers"); return data.data ?? []; },
  });
  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: async () => { const { data } = await api.get("/products"); return data.data ?? []; },
  });
  const { data: employees = [] } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => { const { data } = await api.get("/employees"); return data.data ?? []; },
  });
  const { data: recentJournal = [] } = useQuery({
    queryKey: ["journal", "recent"],
    queryFn: async () => { const { data } = await api.get("/journal-entries?limit=5"); return data.data ?? []; },
  });

  const totalRevenue = useMemo(() => Number(sumDecimal(invoices.map((i: Invoice) => i.total))), [invoices]);
  const postedRevenue = useMemo(() => Number(sumDecimal(invoices.filter((i: Invoice) => i.status === "posted" || i.status === "paid").map((i: Invoice) => i.total))), [invoices]);
  const activeCustomers = useMemo(() => customers.filter((c: Customer) => c.isActive).length, [customers]);
  const totalStock = useMemo(() => products.reduce((sum: number, p: Product) => sum + Number(p.stock || 0), 0), [products]);
  const draftInvoices = useMemo(() => invoices.filter((i: Invoice) => i.status === "draft").length, [invoices]);

  const revenueData = [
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

  const displayData = useMemo(() => {
    if (period === "7d") return revenueData.slice(-2);
    if (period === "90d") return revenueData.slice(-6);
    if (period === "1y") return revenueData;
    return revenueData.slice(-6);
  }, [period]);

  const sparkData = [12, 19, 15, 22, 18, 25, 23, 28, 24, 30, 27, 32];

  const stats = [
    {
      label: "Total Revenue", value: `PGK ${totalRevenue.toLocaleString()}`,
      sparkline: sparkData.map((v) => v * 1000),
      sparkColor: "#D4A934",
      icon: <DiamondIcon className="w-5 h-5" />,
      trend: { value: "12.5%", direction: "up" as const, label: "vs last month" },
      accent: "from-[#D4A934]/10",
    },
    {
      label: "Active Customers", value: activeCustomers,
      sparkline: [8, 11, 9, 14, 12, 16, 15, 18, 17, 20, 19, activeCustomers],
      sparkColor: "#2F7D43",
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
        </svg>
      ),
      accent: "from-[#2F7D43]/10",
    },
    {
      label: "Total Invoices", value: invoices.length,
      sparkline: [3, 5, 4, 7, 6, 9, 8, 11, 10, 13, 12, invoices.length],
      sparkColor: "#CC7722",
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
        </svg>
      ),
      trend: { value: `${draftInvoices} draft`, direction: "neutral" as const },
      accent: "from-[#CC7722]/10",
    },
    {
      label: "Posted Revenue", value: `PGK ${postedRevenue.toLocaleString()}`,
      sparkline: sparkData.map((v) => v * 800),
      sparkColor: "#2F7D43",
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      accent: "from-[#2F7D43]/10",
    },
    {
      label: "Inventory Items", value: products.length,
      sparkline: [5, 8, 7, 11, 10, 14, 13, 16, 15, 18, 17, products.length],
      sparkColor: "#8B4513",
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
        </svg>
      ),
      trend: { value: `${Math.round(totalStock)} in stock`, direction: "neutral" as const },
      accent: "from-[#8B4513]/10",
    },
    {
      label: "Employees", value: employees.length,
      sparkline: [4, 6, 5, 8, 7, 9, 8, 10, 9, 11, 10, employees.length],
      sparkColor: "#24130A",
      icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07" />
        </svg>
      ),
      accent: "from-[#24130A]/10",
    },
  ];

  const journalColumns: ColumnDef<JournalEntry>[] = [
    { accessorKey: "description", header: "Description", cell: ({ row }) => <span className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{row.original.description || "Journal Entry"}</span> },
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-muted)" }}>{row.original.date ? format(new Date(row.original.date), "d MMM yyyy") : ""}</span> },
    { accessorKey: "total", header: "Amount", cell: ({ row }) => <span className="text-sm font-mono font-medium" style={{ color: "var(--color-text)" }}>PGK {Number(row.original.total || 0).toLocaleString()}</span> },
  ];

  const recentInvoices = useMemo(() => {
    return invoices.slice(0, 5).map((i: Invoice) => ({
      ...i,
      customerName: (customers as Customer[]).find((c: Customer) => c.id === i.customerId)?.name || "—",
    }));
  }, [invoices, customers]);

   
  const invoiceColumns: ColumnDef<any>[] = [
    { accessorKey: "number", header: "Invoice", cell: ({ row }) => <Link to={`/invoices/${row.original.id}`} className="text-sm font-mono font-medium" style={{ color: "var(--color-brand)" }}>{row.original.number as string}</Link> },
    { accessorKey: "customerName", header: "Customer" },
    { accessorKey: "total", header: "Amount", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>PGK {Number(row.original.total || 0).toLocaleString()}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => (
      <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-full ${
        row.original.status === "paid" ? "bg-success-50 text-success-700" :
        row.original.status === "posted" ? "bg-brand-50 text-brand-700" :
        row.original.status === "overdue" ? "bg-danger-50 text-danger-700" :
        "bg-surface-100 text-surface-600"
      }`}>
        {row.original.status as string}
      </span>
    )},
  ];

  return (
    <div className="space-y-6">
      {/* Hero header */}
      <div className="relative overflow-hidden rounded-xl border p-6" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
        <div className="absolute inset-0 opacity-[0.025]">
          <svg width="100%" height="100%">
            <defs>
              <pattern id="dash-pat" x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse">
                <path d="M30 5 L55 30 L30 55 L5 30 Z" fill="none" stroke="#D4A934" strokeWidth="1" />
                <circle cx="30" cy="30" r="2" fill="#D4A934" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#dash-pat)" />
          </svg>
        </div>
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex items-center gap-4 flex-1">
            <div className="w-12 h-12 rounded-xl bg-[#24130A] flex items-center justify-center flex-shrink-0">
              <DiamondIcon className="w-6 h-6 text-[#D4A934]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold" style={{ color: "var(--color-text)" }}>Dashboard</h1>
              <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>{format(new Date(), "EEEE, d MMMM yyyy")}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 p-0.5 rounded-lg" style={{ backgroundColor: "var(--color-surface)" }}>
            {["7d", "30d", "90d", "1y"].map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-200 ${
                  p === period ? "shadow-sm" : ""
                }`}
                style={{
                  color: p === period ? "var(--color-text)" : "var(--color-text-muted)",
                  backgroundColor: p === period ? "var(--color-card)" : "transparent",
                }}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Stats with sparklines */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}
            className="relative overflow-hidden border rounded-xl p-4 transition-all duration-200 hover:shadow-sm"
          >
            {stat.accent && (
              <div className={`absolute top-0 left-0 w-24 h-24 bg-gradient-to-br ${stat.accent} to-transparent rounded-br-full`} />
            )}
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-2">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text-muted)" }}>
                  {stat.icon}
                </div>
                <Sparkline data={stat.sparkline} color={stat.sparkColor} />
              </div>
              <p className="text-lg font-bold tracking-tight mb-0.5" style={{ color: "var(--color-text)" }}>{stat.value}</p>
              <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>{stat.label}</p>
              {stat.trend && (
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className={`inline-flex items-center gap-0.5 text-[11px] font-medium px-1.5 py-0.5 rounded-full ${
                    stat.trend.direction === "up" ? "bg-success-50 text-success-700" :
                    (stat.trend.direction as string) === "down" ? "bg-danger-50 text-danger-700" : ""
                  }`} style={stat.trend.direction === "neutral" ? { backgroundColor: "var(--color-surface-hover)", color: "var(--color-text-secondary)" } : undefined}>
                    {stat.trend.direction === "up" ? "↑" : (stat.trend.direction as string) === "down" ? "↓" : "→"} {stat.trend.value}
                  </span>
                  {stat.trend.label && (
                    <span className="text-[11px]" style={{ color: "var(--color-text-muted)" }}>{stat.trend.label}</span>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue trend - wider */}
        <div className="lg:col-span-2 rounded-xl border p-5" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>Financial Overview</h3>
              <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>Monthly revenue, expenses & profit</p>
            </div>
            <div className="flex items-center gap-1 rounded-lg p-0.5" style={{ backgroundColor: "var(--color-surface)" }}>
              {(["revenue", "expenses", "profit"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setChartMetric(m)}
                  className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-all duration-200 ${
                    chartMetric === m ? "shadow-sm" : ""
                  }`}
                  style={{
                    color: chartMetric === m ? "var(--color-text)" : "var(--color-text-muted)",
                    backgroundColor: chartMetric === m ? "var(--color-card)" : "transparent",
                  }}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={displayData}>
                <defs>
                  <linearGradient id="colorMetric" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={chartMetric === "revenue" ? "#2F7D43" : chartMetric === "expenses" ? "#DC2626" : "#D4A934"} stopOpacity={0.15} />
                    <stop offset="95%" stopColor={chartMetric === "revenue" ? "#2F7D43" : chartMetric === "expenses" ? "#DC2626" : "#D4A934"} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" strokeOpacity={0.5} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--color-text-muted)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "var(--color-text-muted)" }} axisLine={false} tickLine={false} tickFormatter={(v) => `PGK ${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{ borderRadius: "10px", border: "1px solid var(--color-border)", backgroundColor: "var(--color-card)" }}
                   
                  formatter={(value: any) => [`PGK ${Number(value).toLocaleString()}`, chartMetric.charAt(0).toUpperCase() + chartMetric.slice(1)]}
                />
                <Area type="monotone" dataKey={chartMetric} stroke={chartMetric === "revenue" ? "#2F7D43" : chartMetric === "expenses" ? "#DC2626" : "#D4A934"} strokeWidth={2.5} fill="url(#colorMetric)" dot={{ r: 3 }} activeDot={{ r: 5 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Account distribution */}
        <div className="rounded-xl border p-5" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>Account Mix</h3>
              <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>Distribution by type</p>
            </div>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[
                    { name: "Assets", value: accounts.filter((a: Account) => a.type === "asset").length },
                    { name: "Liabilities", value: accounts.filter((a: Account) => a.type === "liability").length },
                    { name: "Equity", value: accounts.filter((a: Account) => a.type === "equity").length },
                    { name: "Income", value: accounts.filter((a: Account) => a.type === "income").length },
                    { name: "Expenses", value: accounts.filter((a: Account) => a.type === "expense").length },
                  ]}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {COLORS.map((color, i) => (
                    <Cell key={i} fill={color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: "10px", border: "1px solid var(--color-border)", backgroundColor: "var(--color-card)" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-2 justify-center">
            {["Assets", "Liabilities", "Equity", "Income", "Expenses"].map((label, i) => (
              <div key={label} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded" style={{ backgroundColor: PIE_COLORS[i] }} />
                <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Invoices */}
        <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
            <div>
              <h3 className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>Recent Invoices</h3>
              <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>Latest billing activity</p>
            </div>
            <Link to="/invoices" className="text-xs font-medium px-3 py-1.5 rounded-lg transition-colors" style={{ color: "var(--color-brand)", backgroundColor: "var(--color-brand-bg, rgba(211,154,41,0.1))" }}>
              View all
            </Link>
          </div>
          <div className="divide-y" style={{ borderColor: "var(--color-border)" }}>
            {recentInvoices.length === 0 ? (
              <p className="text-sm text-center py-8" style={{ color: "var(--color-text-muted)" }}>No invoices yet</p>
            ) : (
              recentInvoices.map((inv: { id: string; number: string; total: number | string; customerName: string; status: string }) => (
                <Link key={inv.id} to={`/invoices/${inv.id}`} className="flex items-center justify-between px-5 py-3 transition-colors hover:bg-surface-50/50">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: "var(--color-surface-hover)", color: "var(--color-text-muted)" }}>
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate" style={{ color: "var(--color-text)" }}>{inv.number}</p>
                      <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>{inv.customerName}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="text-sm font-mono font-medium" style={{ color: "var(--color-text)" }}>
                      PGK {Number(inv.total || 0).toLocaleString()}
                    </span>
                    <span className={`inline-flex items-center px-2 py-0.5 text-[11px] font-medium rounded-full ${
                      inv.status === "paid" ? "bg-success-50 text-success-700" :
                      inv.status === "posted" ? "bg-brand-50 text-brand-700" :
                      inv.status === "overdue" ? "bg-danger-50 text-danger-700" :
                      "bg-surface-100 text-surface-600"
                    }`}>
                      {inv.status}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Recent Journal Entries */}
        <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
            <div>
              <h3 className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>Recent Journal Entries</h3>
              <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>Latest transactions</p>
            </div>
            <Link to="/journal" className="text-xs font-medium px-3 py-1.5 rounded-lg transition-colors" style={{ color: "var(--color-brand)", backgroundColor: "var(--color-brand-bg, rgba(211,154,41,0.1))" }}>
              View all
            </Link>
          </div>
          <div className="divide-y" style={{ borderColor: "var(--color-border)" }}>
            {recentJournal.length === 0 ? (
              <p className="text-sm text-center py-8" style={{ color: "var(--color-text-muted)" }}>No journal entries yet</p>
            ) : (
              recentJournal.slice(0, 5).map((entry: JournalEntry) => (
                <Link key={entry.id} to={`/journal`} className="flex items-center justify-between px-5 py-3 transition-colors hover:bg-surface-50/50">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: "var(--color-surface-hover)", color: "var(--color-text-muted)" }}>
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate" style={{ color: "var(--color-text)" }}>{entry.description || "Journal Entry"}</p>
                      <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>{entry.date ? format(new Date(entry.date), "d MMM yyyy") : ""}</p>
                    </div>
                  </div>
                  <span className="text-sm font-mono font-medium flex-shrink-0" style={{ color: "var(--color-text)" }}>
                    PGK {Number(entry.total || 0).toLocaleString()}
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="rounded-xl border p-5" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg bg-[#24130A] flex items-center justify-center">
            <DiamondIcon className="w-4 h-4 text-[#D4A934]" />
          </div>
          <div>
            <h3 className="text-sm font-semibold" style={{ color: "var(--color-text)" }}>Quick Actions</h3>
            <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>Common tasks — press <kbd className="px-1 py-0.5 text-[10px] font-mono rounded border" style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}>G</kbd> then a letter</p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {QUICK_ACTIONS.map((action) => (
            <Link
              key={action.href}
              to={action.href}
              className="relative overflow-hidden flex flex-col gap-1.5 px-4 py-3.5 border rounded-xl hover:shadow-sm transition-all duration-200 group" style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}
            >
              <div className={`absolute top-0 right-0 w-16 h-16 bg-gradient-to-bl ${action.color} to-transparent rounded-bl-full`} />
              <span className="relative text-xl">{action.icon}</span>
              <span className="relative text-sm font-medium group-hover:text-brand-600 transition-colors" style={{ color: "var(--color-text)" }}>{action.label}</span>
              <div className="relative flex items-center justify-between">
                <span className="relative text-xs" style={{ color: "var(--color-text-muted)" }}>{action.desc}</span>
                <span className="relative text-[10px] font-mono px-1.5 py-0.5 rounded" style={{ backgroundColor: "var(--color-surface-hover)", color: "var(--color-text-muted)" }}>{action.hotkey}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Bottom decorative strip */}
      <div className="w-full h-1.5 flex overflow-hidden rounded-full">
        {Array.from({ length: 40 }).map((_, i) => (
          <div key={i} className="flex-1" style={{ backgroundColor: i % 6 === 0 ? "#D4A934" : i % 6 === 1 ? "#CC7722" : i % 6 === 2 ? "#2F7D43" : i % 6 === 3 ? "#D4A934" : i % 6 === 4 ? "#8B4513" : "#24130A" }} />
        ))}
      </div>
    </div>
  );
}
