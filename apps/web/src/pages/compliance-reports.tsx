import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, StatCard } from "../components/index.js";

export function ComplianceReportsPage() {
  const { data: summary, isLoading } = useQuery({
    queryKey: ["compliance-reports"],
    queryFn: async () => { const { data } = await api.get("/compliance-reports/summary"); return data.data; },
  });

  return (
    <div className="page-container">
      <PageHeaderV2 title="Compliance Reports" subtitle="PNG regulatory compliance overview" />
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => <div key={i} className="card p-4 h-24 animate-pulse bg-gray-100" />)}
        </div>
      ) : summary ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Total IRC Records" value={String(summary.totalIrcRecords)} />
          <StatCard label="SWT Filed" value={String(summary.totalSwtFiled)} />
          <StatCard label="SWT Due" value={String(summary.totalSwtDue)} />
          <StatCard label="WHT Records" value={String(summary.totalWhtRecords)} />
          <StatCard label="Total WHT Amount" value={`PGK ${parseFloat(summary.totalWhtAmount).toLocaleString()}`} />
          <StatCard label="Annual Returns" value={String(summary.totalAnnualReturns)} />
          <StatCard label="Returns Filed" value={String(summary.totalAnnualReturnsFiled)} />
          <StatCard label="Payroll Tax" value={`PGK ${parseFloat(summary.totalPayrollTax).toLocaleString()}`} />
        </div>
      ) : null}
    </div>
  );
}
