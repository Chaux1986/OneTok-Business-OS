import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Loan { id: string; employeeId: string; loanType: string; principalAmount: string; outstandingBalance: string; interestRate: string; installmentAmount: string; totalInstallments: string; installmentsPaid: string; startDate: string; endDate: string; status: string; }
interface Employee { id: string; firstName: string; lastName: string; employeeNumber: string; }

export function LoansPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ employeeId: "", loanType: "personal", principalAmount: "0", interestRate: "", installmentAmount: "0", totalInstallments: "1", startDate: new Date().toISOString().split("T")[0], endDate: "", notes: "" });

  const { data: loans = [], isLoading } = useQuery({
    queryKey: ["loans"],
    queryFn: async () => { const { data } = await api.get("/loans"); return data.data as Loan[]; },
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => { const { data } = await api.get("/employees"); return data.data as Employee[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/loans", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["loans"] }); setShowForm(false); toast.success("Loan created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/loans/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["loans"] }); setDeletingId(null); toast.success("Loan deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function getEmployeeName(id: string) { const e = employees.find((e) => e.id === id); return e ? `${e.firstName} ${e.lastName}` : "—"; }

  const columns: ColumnDef<Loan>[] = [
    { accessorKey: "employeeId", header: "Employee", cell: ({ row }) => <span className="text-sm font-medium">{getEmployeeName(row.original.employeeId)}</span> },
    { accessorKey: "loanType", header: "Type", cell: ({ row }) => <span className="text-sm capitalize">{row.original.loanType}</span> },
    { accessorKey: "principalAmount", header: "Principal", cell: ({ row }) => <span className="text-sm font-mono">PGK {parseFloat(row.original.principalAmount).toLocaleString()}</span> },
    { accessorKey: "outstandingBalance", header: "Balance", cell: ({ row }) => <span className="text-sm font-mono">PGK {parseFloat(row.original.outstandingBalance).toLocaleString()}</span> },
    { accessorKey: "installmentAmount", header: "Instalment", cell: ({ row }) => <span className="text-sm font-mono">PGK {parseFloat(row.original.installmentAmount).toLocaleString()}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Employee Loans" subtitle="Manage employee loans and repayment schedules."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Loan</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="loans"
        title="All loans"
        subtitle="Search, sort, and export loans"
        columns={columns} data={loans} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No loans" emptyDescription="Issue loans to employees."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Create Loan</button>}
      />
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="Create Employee Loan"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.employeeId || createMutation.isPending}>Create</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Employee</label>
            <select value={form.employeeId} onChange={(e) => setForm((p) => ({ ...p, employeeId: e.target.value }))} className="select">
              <option value="">Select employee</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.employeeNumber} - {e.firstName} {e.lastName}</option>)}
            </select>
          </div>
          <div><label className="label">Loan Type</label>
            <select value={form.loanType} onChange={(e) => setForm((p) => ({ ...p, loanType: e.target.value }))} className="select">
              <option value="personal">Personal</option><option value="emergency">Emergency</option>
              <option value="education">Education</option><option value="housing">Housing</option>
              <option value="vehicle">Vehicle</option><option value="other">Other</option>
            </select>
          </div>
          <div><label className="label">Principal Amount (PGK)</label><input type="number" step="0.01" value={form.principalAmount} onChange={(e) => setForm((p) => ({ ...p, principalAmount: e.target.value }))} className="input" /></div>
          <div><label className="label">Interest Rate (%)</label><input type="number" step="0.01" value={form.interestRate} onChange={(e) => setForm((p) => ({ ...p, interestRate: e.target.value }))} className="input" placeholder="0" /></div>
          <div><label className="label">Installment Amount</label><input type="number" step="0.01" value={form.installmentAmount} onChange={(e) => setForm((p) => ({ ...p, installmentAmount: e.target.value }))} className="input" /></div>
          <div><label className="label">Total Installments</label><input type="number" value={form.totalInstallments} onChange={(e) => setForm((p) => ({ ...p, totalInstallments: e.target.value }))} className="input" /></div>
          <div><label className="label">Start Date</label><input type="date" value={form.startDate} onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))} className="input" /></div>
          <div><label className="label">End Date</label><input type="date" value={form.endDate} onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))} className="input" /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure? This will permanently delete this loan record." confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
