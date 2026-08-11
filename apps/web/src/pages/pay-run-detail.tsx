import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, EmptyState } from "../components/index.js";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";

interface PaySlip {
  id: string; number: string; employeeId: string;
  employeeName: string; employeeNumber: string;
  grossPay: string; tax: string; superannuation: string;
  totalDeductions: string; netPay: string; status: string;
}

interface PayRun {
  id: string; number: string; name: string;
  startDate: string; endDate: string; payDate: string;
  status: string; employeeCount: number;
  totalGross: string; totalTax: string; totalDeductions: string;
  totalNet: string; slips: PaySlip[];
}

function fmt(n: string) {
  return Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });
}

export function PayRunDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: payRun, isLoading, error } = useQuery({
    queryKey: ["pay-run", id],
    queryFn: async () => { const { data } = await api.get(`/pay-runs/${id}`); return data.data as PayRun; },
    enabled: !!id,
  });

  const approveMutation = useMutation({
    mutationFn: async () => api.post(`/pay-runs/${id}/approve`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["pay-run", id] }); toast.success("Pay run approved"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const processMutation = useMutation({
    mutationFn: async () => api.post(`/pay-runs/${id}/process`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["pay-run", id] }); toast.success("Pay run processed"); },
    onError: (err: Error) => toast.error(err.message),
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

  if (error || !payRun) {
    return (
      <div className="page-container">
                <EmptyState title="Pay run not found" description="This pay run could not be loaded or does not exist."
          action={<Link to="/pay-runs" className="btn-primary">Back to Pay Runs</Link>}
        />
      </div>
    );
  }

  const columns: ColumnDef<PaySlip>[] = [
    { accessorKey: "number", header: "Slip #", cell: ({ row }) => (
      <Link to={`/pay-slips/${row.original.id}`} className="text-sm font-mono font-medium text-brand-600 hover:text-brand-700">
        {row.original.number}
      </Link>
    )},
    { accessorKey: "employeeName", header: "Employee", cell: ({ row }) => (
      <div>
        <p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{row.original.employeeName}</p>
        <p className="text-xs font-mono" style={{ color: "var(--color-text-muted)" }}>{row.original.employeeNumber}</p>
      </div>
    )},
    { accessorKey: "grossPay", header: "Gross", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{fmt(row.original.grossPay)}</span> },
    { accessorKey: "tax", header: "Tax", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-danger)" }}>{fmt(row.original.tax)}</span> },
    { accessorKey: "superannuation", header: "Super", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text-muted)" }}>{fmt(row.original.superannuation)}</span> },
    { accessorKey: "netPay", header: "Net Pay", cell: ({ row }) => <span className="text-sm font-mono font-semibold" style={{ color: "var(--color-success)" }}>{fmt(row.original.netPay)}</span> },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <Link to={`/pay-slips/${row.original.id}`} className="text-xs text-brand-600 hover:text-brand-700 font-medium">
          View
        </Link>
      ),
    },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2
        title={`${payRun.name || payRun.number}`}
        subtitle={`${payRun.number} · ${payRun.startDate} to ${payRun.endDate} · ${payRun.employeeCount} employees`}
        actions={
          <div className="flex gap-2">
            <button className="btn-secondary" onClick={() => navigate("/pay-runs")}>Back</button>
            {payRun.status === "draft" && (
              <button className="btn-primary" onClick={() => approveMutation.mutate()} disabled={approveMutation.isPending}>
                Approve
              </button>
            )}
            {payRun.status === "approved" && (
              <button className="btn-success" onClick={() => processMutation.mutate()} disabled={processMutation.isPending}>
                Process
              </button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Total Gross</p>
          <p className="text-xl font-bold font-mono" style={{ color: "var(--color-text)" }}>{fmt(payRun.totalGross)}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Total Tax</p>
          <p className="text-xl font-bold font-mono" style={{ color: "var(--color-danger)" }}>{fmt(payRun.totalTax)}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Total Deductions</p>
          <p className="text-xl font-bold font-mono" style={{ color: "var(--color-text-muted)" }}>{fmt(payRun.totalDeductions)}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Net Pay</p>
          <p className="text-xl font-bold font-mono" style={{ color: "var(--color-success)" }}>{fmt(payRun.totalNet)}</p>
        </div>
      </div>

      <div className="card p-6 mb-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Pay Run #</p>
            <p className="text-sm font-mono font-medium" style={{ color: "var(--color-text)" }}>{payRun.number}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Status</p>
            <StatusBadge status={payRun.status} />
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Pay Date</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{payRun.payDate}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Employees</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{payRun.employeeCount}</p>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="px-6 py-4 border-b" style={{ borderColor: "var(--color-border)" }}>
          <h3 className="text-base font-semibold" style={{ color: "var(--color-text)" }}>Pay Slips</h3>
        </div>
        <AdvancedDataTable
          columns={columns}
          data={payRun.slips}
          searchable={true}
          pageSize={25}
          emptyTitle="No pay slips"
          emptyDescription="No employees were included in this pay run."
        />
      </div>
    </div>
  );
}
