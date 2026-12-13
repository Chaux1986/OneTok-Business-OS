import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Advance { id: string; employeeId: string; amount: string; requestDate: string; repaymentDate: string; repaymentInstallments: string; installmentAmount: string; outstandingBalance: string; status: string; reason: string; }
interface Employee { id: string; firstName: string; lastName: string; employeeNumber: string; }

export function AdvancesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ employeeId: "", amount: "0", requestDate: new Date().toISOString().split("T")[0], repaymentDate: "", repaymentInstallments: "1", reason: "" });

  const { data: advances = [], isLoading } = useQuery({
    queryKey: ["advances"],
    queryFn: async () => { const { data } = await api.get("/advances"); return data.data as Advance[]; },
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => { const { data } = await api.get("/employees"); return data.data as Employee[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/advances", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["advances"] }); setShowForm(false); toast.success("Salary advance created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/advances/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["advances"] }); setDeletingId(null); toast.success("Advance deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const approveMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/advances/${id}/approve`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["advances"] }); toast.success("Advance approved"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function getEmployeeName(id: string) { const e = employees.find((e) => e.id === id); return e ? `${e.firstName} ${e.lastName}` : "—"; }

  const columns: ColumnDef<Advance>[] = [
    { accessorKey: "employeeId", header: "Employee", cell: ({ row }) => <span className="text-sm font-medium">{getEmployeeName(row.original.employeeId)}</span> },
    { accessorKey: "amount", header: "Amount", cell: ({ row }) => <span className="text-sm font-mono">PGK {parseFloat(row.original.amount).toLocaleString()}</span> },
    { accessorKey: "requestDate", header: "Requested", cell: ({ row }) => <span className="text-sm">{row.original.requestDate}</span> },
    { accessorKey: "outstandingBalance", header: "Balance", cell: ({ row }) => <span className="text-sm font-mono">PGK {parseFloat(row.original.outstandingBalance || row.original.amount).toLocaleString()}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        {row.original.status === "pending" && <button onClick={(e) => { e.stopPropagation(); approveMutation.mutate(row.original.id); }} className="btn-ghost text-xs text-green-600">Approve</button>}
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Salary Advances" subtitle="Manage salary advances and repayments."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Advance</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="advances"
        title="All advances"
        subtitle="Search, sort, and export advances"
        columns={columns} data={advances} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No salary advances" emptyDescription="Process salary advances for employees."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Create Advance</button>}
      />
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="Create Salary Advance"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.employeeId || createMutation.isPending}>Create</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Employee</label>
            <select value={form.employeeId} onChange={(e) => setForm((p) => ({ ...p, employeeId: e.target.value }))} className="select">
              <option value="">Select employee</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.employeeNumber} - {e.firstName} {e.lastName}</option>)}
            </select>
          </div>
          <div><label className="label">Amount (PGK)</label><input type="number" step="0.01" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} className="input" /></div>
          <div><label className="label">Request Date</label><input type="date" value={form.requestDate} onChange={(e) => setForm((p) => ({ ...p, requestDate: e.target.value }))} className="input" /></div>
          <div><label className="label">Repayment Date</label><input type="date" value={form.repaymentDate} onChange={(e) => setForm((p) => ({ ...p, repaymentDate: e.target.value }))} className="input" /></div>
          <div><label className="label">Repayment Installments</label><input type="number" min="1" value={form.repaymentInstallments} onChange={(e) => setForm((p) => ({ ...p, repaymentInstallments: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Reason</label><textarea value={form.reason} onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))} className="input" rows={2} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
