import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, StatusBadge, EmptyState } from "../components/index.js";
import { sumDecimal } from "../lib/money.js";

interface PaySlipLine {
  id: string;
  type: "earning" | "deduction";
  category: string;
  name: string;
  amount: string;
}

interface PaySlip {
  id: string; number: string; employeeId: string;
  employeeName: string; employeeNumber: string;
  employeeDepartment: string | null;
  payRunId: string; payRunNumber: string; payRunName: string;
  startDate: string; endDate: string; payDate: string;
  grossPay: string; tax: string; superannuation: string;
  totalDeductions: string; netPay: string; status: string;
  lines: PaySlipLine[];
}

function fmt(n: string) {
  return Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });
}

export function PaySlipDetailPage() {
  const { id } = useParams();

  const { data: slip, isLoading, error } = useQuery({
    queryKey: ["pay-slip", id],
    queryFn: async () => { const { data } = await api.get(`/pay-slips/${id}`); return data.data as PaySlip; },
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
          <div className="h-32 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
          <div className="h-64 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
        </div>
      </div>
    );
  }

  if (error || !slip) {
    return (
      <div className="page-container">
                <EmptyState title="Pay slip not found" description="This pay slip could not be loaded or does not exist."
          action={<Link to="/pay-runs" className="btn-primary">Back to Pay Runs</Link>}
        />
      </div>
    );
  }

  const earnings = slip.lines.filter((l) => l.type === "earning");
  const deductions = slip.lines.filter((l) => l.type === "deduction");
  const earningsTotal = sumDecimal(earnings.map((l) => l.amount));
  const deductionsTotal = sumDecimal(deductions.map((l) => l.amount));

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <PageHeaderV2
        title={`Pay Slip ${slip.number}`}
        subtitle={slip.employeeName}
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Pay Runs", href: "/pay-runs" },
          { label: slip.payRunName || slip.payRunNumber, href: `/pay-runs/${slip.payRunId}` },
          { label: slip.number },
        ]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="card p-6 space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide" style={{ color: "var(--color-text-muted)" }}>Employee</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Name</span><span className="font-medium" style={{ color: "var(--color-text)" }}>{slip.employeeName}</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Number</span><span className="font-mono" style={{ color: "var(--color-text)" }}>{slip.employeeNumber}</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Department</span><span style={{ color: "var(--color-text)" }}>{slip.employeeDepartment || "—"}</span></div>
          </div>
        </div>
        <div className="card p-6 space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide" style={{ color: "var(--color-text-muted)" }}>Period</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Start</span><span style={{ color: "var(--color-text)" }}>{slip.startDate}</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>End</span><span style={{ color: "var(--color-text)" }}>{slip.endDate}</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Pay Date</span><span style={{ color: "var(--color-text)" }}>{slip.payDate}</span></div>
            <div className="flex justify-between"><span style={{ color: "var(--color-text-muted)" }}>Status</span><StatusBadge status={slip.status || "active"} /></div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="px-6 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
          <h3 className="text-base font-semibold" style={{ color: "var(--color-text)" }}>Earnings</h3>
        </div>
        {earnings.length === 0 ? (
          <div className="p-6 text-center text-sm" style={{ color: "var(--color-text-muted)" }}>No earnings</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b" style={{ borderColor: "var(--color-border)" }}>
                <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Category</th>
                <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Name</th>
                <th className="text-right px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {earnings.map((l) => (
                <tr key={l.id} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                  <td className="px-6 py-3 text-sm capitalize" style={{ color: "var(--color-text-secondary)" }}>{l.category}</td>
                  <td className="px-6 py-3 text-sm" style={{ color: "var(--color-text)" }}>{l.name}</td>
                  <td className="px-6 py-3 text-sm font-mono text-right" style={{ color: "var(--color-text)" }}>{fmt(l.amount)}</td>
                </tr>
              ))}
              <tr className="font-semibold">
                <td colSpan={2} className="px-6 py-3 text-sm" style={{ color: "var(--color-text)" }}>Total Earnings</td>
                <td className="px-6 py-3 text-sm font-mono text-right" style={{ color: "var(--color-success)" }}>{fmt(String(earningsTotal))}</td>
              </tr>
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <div className="px-6 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
          <h3 className="text-base font-semibold" style={{ color: "var(--color-text)" }}>Deductions</h3>
        </div>
        {deductions.length === 0 ? (
          <div className="p-6 text-center text-sm" style={{ color: "var(--color-text-muted)" }}>No deductions</div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b" style={{ borderColor: "var(--color-border)" }}>
                <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Category</th>
                <th className="text-left px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Name</th>
                <th className="text-right px-6 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {deductions.map((l) => (
                <tr key={l.id} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                  <td className="px-6 py-3 text-sm capitalize" style={{ color: "var(--color-text-secondary)" }}>{l.category}</td>
                  <td className="px-6 py-3 text-sm" style={{ color: "var(--color-text)" }}>{l.name}</td>
                  <td className="px-6 py-3 text-sm font-mono text-right" style={{ color: "var(--color-danger)" }}>{fmt(l.amount)}</td>
                </tr>
              ))}
              <tr className="font-semibold">
                <td colSpan={2} className="px-6 py-3 text-sm" style={{ color: "var(--color-text)" }}>Total Deductions</td>
                <td className="px-6 py-3 text-sm font-mono text-right" style={{ color: "var(--color-danger)" }}>{fmt(String(deductionsTotal))}</td>
              </tr>
            </tbody>
          </table>
        )}
      </div>

      <div className="card p-6">
        <div className="space-y-3">
          <div className="flex justify-between text-sm"><span style={{ color: "var(--color-text-muted)" }}>Gross Pay</span><span className="font-mono" style={{ color: "var(--color-text)" }}>{fmt(slip.grossPay)}</span></div>
          <div className="flex justify-between text-sm"><span style={{ color: "var(--color-text-muted)" }}>Tax Withheld</span><span className="font-mono" style={{ color: "var(--color-danger)" }}>{fmt(slip.tax)}</span></div>
          <div className="flex justify-between text-sm"><span style={{ color: "var(--color-text-muted)" }}>Superannuation</span><span className="font-mono" style={{ color: "var(--color-text-muted)" }}>{fmt(slip.superannuation)}</span></div>
          <div className="flex justify-between text-sm"><span style={{ color: "var(--color-text-muted)" }}>Other Deductions</span><span className="font-mono" style={{ color: "var(--color-text-muted)" }}>{fmt(String(Math.max(0, Number(slip.totalDeductions) - Number(slip.superannuation))))}</span></div>
          <div className="flex justify-between text-base font-bold pt-3 border-t" style={{ borderColor: "var(--color-border)" }}>
            <span style={{ color: "var(--color-text)" }}>Net Pay</span>
            <span className="font-mono" style={{ color: "var(--color-success)" }}>{fmt(slip.netPay)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
