import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, StatusBadge } from "../components/index.js";

interface PayrollSummary {
  employeeCount: number; runCount: number; totalGross: string; totalNet: string;
  totalTax: string; averageGrossPerRun: string; recentRuns: number;
}

export function PayrollReportsPage() {
  const { data: summary, isLoading } = useQuery({
    queryKey: ["payroll-reports", "summary"],
    queryFn: async () => { const { data } = await api.get("/payroll-reports/summary"); return data.data as PayrollSummary; },
  });

  const { data: payRuns = [] } = useQuery({
    queryKey: ["pay-runs"],
    queryFn: async () => { const { data } = await api.get("/pay-runs"); return data.data as { id: string; name: string; status: string; payDate: string; totalGross: string; totalNet: string; }[]; },
  });

  function StatCard({ label, value, color }: { label: string; value: string; color?: string }) {
    return (
      <div className="rounded-xl border p-4" style={{ borderColor: "var(--color-border)", backgroundColor: "var(--color-surface)" }}>
        <p className="text-xs uppercase tracking-wider font-medium" style={{ color: "var(--color-text-muted)" }}>{label}</p>
        <p className={`text-2xl font-bold ${color || "text-brand-600"}`}>{value}</p>
      </div>
    );
  }

  function SectionCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
    return (
      <div className="rounded-xl border p-5" style={{ borderColor: "var(--color-border)", backgroundColor: "var(--color-surface)" }}>
        <div className="mb-4"><h3 className="text-base font-semibold">{title}</h3><p className="text-xs" style={{ color: "var(--color-text-muted)" }}>{subtitle}</p></div>
        {children}
      </div>
    );
  }

  return (
    <div className="page-container">
      <PageHeaderV2 title="Payroll Reports" subtitle="Payroll summaries and analytics" />

      {isLoading ? <p className="text-sm text-gray-500">Loading...</p> : summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard label="Employees" value={String(summary.employeeCount)} />
          <StatCard label="Pay Runs" value={String(summary.runCount)} />
          <StatCard label="Total Gross" value={`PGK ${parseFloat(summary.totalGross).toLocaleString()}`} />
          <StatCard label="Total Net" value={`PGK ${parseFloat(summary.totalNet).toLocaleString()}`} />
          <StatCard label="Total Tax" value={`PGK ${parseFloat(summary.totalTax).toLocaleString()}`} color="text-danger-600" />
          <StatCard label="Avg Gross/Run" value={`PGK ${parseFloat(summary.averageGrossPerRun).toLocaleString()}`} />
        </div>
      )}

      <SectionCard title="Pay Run History" subtitle={`${payRuns.length} pay runs`}>
        <div className="space-y-2 mt-3">
          {payRuns.slice(0, 20).map((pr) => (
            <div key={pr.id} className="flex items-center justify-between p-3 rounded-lg border" style={{ borderColor: "var(--color-border)" }}>
              <div>
                <p className="text-sm font-medium">{pr.name}</p>
                <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>{pr.payDate}</p>
              </div>
              <div className="text-right">
                <StatusBadge status={pr.status} />
                <p className="text-xs font-mono mt-1">Gross: PGK {parseFloat(pr.totalGross || "0").toLocaleString()}</p>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
