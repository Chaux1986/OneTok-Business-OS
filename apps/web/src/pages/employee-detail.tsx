import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, TabbedLayout } from "../components/index.js";
import type { ColumnDef } from "@tanstack/react-table";

interface Employee {
  id: string; employeeNumber: string; firstName: string; lastName: string;
  email: string | null; department: string | null; position: string | null;
  employmentType: string; payFrequency: string; baseSalary: string;
  isActive: boolean; startDate: string | null;
}

interface LeaveRequest {
  id: string; employeeId: string; leaveType: string; startDate: string;
  endDate: string; days: number; reason: string | null;
  status: string; approvedBy: string | null;
}

interface LeaveBalance {
  id: string; leaveType: string; totalEntitlement: string; used: string; year: string;
}

interface PayRunEntry {
  id: string; payRunId: string; grossPay: string; netPay: string; status: string;
}

export function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: employee, isLoading, error } = useQuery({
    queryKey: ["employee", id],
    queryFn: async () => { const { data } = await api.get(`/employees/${id}`); return data.data as Employee; },
    enabled: !!id,
  });

  const { data: leaveRequests = [], isLoading: lrLoading } = useQuery({
    queryKey: ["employee-leave-requests", id],
    queryFn: async () => { const { data } = await api.get(`/leave-requests?employeeId=${id}`); return data.data as LeaveRequest[]; },
    enabled: !!id,
  });

  const { data: payEntries = [], isLoading: payLoading } = useQuery({
    queryKey: ["employee-pay-entries", id],
    queryFn: async () => { const { data } = await api.get(`/pay-runs?employeeId=${id}`); return data.data as PayRunEntry[]; },
    enabled: !!id,
  });

  const { data: leaveBalances = [] } = useQuery({
    queryKey: ["employee-leave-balances", id],
    queryFn: async () => { const { data } = await api.get(`/employees/${id}/leave-balances`); return data.data as LeaveBalance[]; },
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

  if (error || !employee) {
    return (
      <div className="page-container">
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: "var(--color-danger-bg)" }}>
            <svg className="w-8 h-8" style={{ color: "var(--color-danger)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--color-text)" }}>Employee not found</h2>
          <p className="text-sm mb-6" style={{ color: "var(--color-text-secondary)" }}>This employee could not be loaded or does not exist.</p>
          <Link to="/employees" className="btn-primary">Back to Employees</Link>
        </div>
      </div>
    );
  }

  const fmtSalary = (n: string) => Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });

  const lrColumns: ColumnDef<LeaveRequest>[] = [
    { accessorKey: "leaveType", header: "Type", cell: ({ row }) => <span className="text-sm capitalize" style={{ color: "var(--color-text)" }}>{row.original.leaveType.replace("_", " ")}</span> },
    { accessorKey: "startDate", header: "Start", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.startDate}</span> },
    { accessorKey: "endDate", header: "End", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.endDate}</span> },
    { accessorKey: "days", header: "Days", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text)" }}>{row.original.days}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  const payColumns: ColumnDef<PayRunEntry>[] = [
    { accessorKey: "grossPay", header: "Gross Pay", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{fmtSalary(row.original.grossPay)}</span> },
    { accessorKey: "netPay", header: "Net Pay", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{fmtSalary(row.original.netPay)}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  const groupedBalances = leaveBalances.reduce((acc, b) => {
    if (!acc[b.year]) acc[b.year] = [];
    acc[b.year].push(b);
    return acc;
  }, {} as Record<string, LeaveBalance[]>);

  return (
    <div className="page-container">
      <PageHeaderV2 title={`${employee.firstName} ${employee.lastName}`} subtitle={`Employee #${employee.employeeNumber}`} />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Base Salary</p>
          <p className="text-xl font-bold" style={{ color: "var(--color-text)" }}>{fmtSalary(employee.baseSalary)}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Department</p>
          <p className="text-xl font-bold" style={{ color: "var(--color-text)" }}>{employee.department || "—"}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Leave Requests</p>
          <p className="text-xl font-bold" style={{ color: "var(--color-text)" }}>{leaveRequests.length}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Leave Balance (Annual)</p>
          <p className="text-xl font-bold" style={{ color: "var(--color-text)" }}>
            {(() => {
              const annual = leaveBalances.find((b) => b.leaveType === "annual");
              if (!annual) return "—";
              const remaining = Number(annual.totalEntitlement) - Number(annual.used);
              return `${remaining.toFixed(1)}d`;
            })()}
          </p>
        </div>
      </div>

      {leaveBalances.length > 0 && (
        <div className="card p-5 mb-6">
          <h3 className="text-xs font-semibold uppercase tracking-wider mb-4" style={{ color: "var(--color-text-muted)" }}>Leave Balances</h3>
          {Object.entries(groupedBalances).map(([year, balances]) => (
            <div key={year} className="mb-3 last:mb-0">
              <p className="text-xs font-medium mb-2" style={{ color: "var(--color-text-secondary)" }}>{year}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {balances.map((b) => {
                  const total = Number(b.totalEntitlement);
                  const used = Number(b.used);
                  const remaining = total - used;
                  const pct = total > 0 ? (used / total) * 100 : 0;
                  return (
                    <div key={b.id} className="rounded-lg border p-3" style={{ borderColor: "var(--color-border)", backgroundColor: "var(--color-surface)" }}>
                      <p className="text-sm font-medium capitalize mb-1" style={{ color: "var(--color-text)" }}>{b.leaveType.replace("_", " ")}</p>
                      <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
                        <span className="font-semibold">{remaining.toFixed(1)}d</span> remaining of {total.toFixed(1)}d
                      </p>
                      <div className="w-full h-1.5 rounded-full mt-2" style={{ backgroundColor: "var(--color-surface-hover)" }}>
                        <div className="h-full rounded-full" style={{ width: `${Math.min(pct, 100)}%`, backgroundColor: pct > 80 ? "var(--color-danger)" : "var(--color-brand)" }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card p-6 mb-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Employee Number</p>
            <p className="text-sm font-mono font-medium" style={{ color: "var(--color-text)" }}>{employee.employeeNumber}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Email</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{employee.email || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Position</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{employee.position || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Employment Type</p>
            <p className="text-sm capitalize" style={{ color: "var(--color-text)" }}>{employee.employmentType.replace("_", " ")}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Pay Frequency</p>
            <p className="text-sm capitalize" style={{ color: "var(--color-text)" }}>{employee.payFrequency}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Start Date</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{employee.startDate || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Status</p>
            <StatusBadge status={employee.isActive ? "active" : "inactive"} />
          </div>
        </div>
      </div>

      <TabbedLayout
        tabs={[
          { id: "leave", label: "Leave Requests", badge: leaveRequests.length, content: (
            <AdvancedDataTable
              columns={lrColumns}
              data={leaveRequests}
              isLoading={lrLoading}
              searchable={false}
              pageSize={10}
              emptyTitle="No leave requests"
              emptyDescription="This employee has no leave requests yet."
            />
          )},
          { id: "pay", label: "Pay History", badge: payEntries.length, content: (
            <AdvancedDataTable
              columns={payColumns}
              data={payEntries}
              isLoading={payLoading}
              searchable={false}
              pageSize={10}
              emptyTitle="No pay entries"
              emptyDescription="This employee has no pay history yet."
            />
          )},
        ]}
      />
    </div>
  );
}
