import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Allowance { id: string; employeeId: string; name: string; type: string; amount: string; frequency: string; isTaxable: boolean; isActive: boolean; description: string; }
interface Employee { id: string; firstName: string; lastName: string; employeeNumber: string; }

export function AllowancesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({ employeeId: "", name: "", type: "fixed", amount: "0", frequency: "monthly", isTaxable: true, description: "" });

  const { data: allowances = [], isLoading } = useQuery({
    queryKey: ["allowances"],
    queryFn: async () => { const { data } = await api.get("/allowances"); return data.data as Allowance[]; },
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => { const { data } = await api.get("/employees"); return data.data as Employee[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/allowances", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["allowances"] }); setShowForm(false); toast.success("Allowance created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/allowances/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["allowances"] }); setDeletingId(null); toast.success("Allowance deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function getEmployeeName(id: string) { const e = employees.find((e) => e.id === id); return e ? `${e.firstName} ${e.lastName}` : "—"; }

  const columns: ColumnDef<Allowance>[] = [
    { accessorKey: "employeeId", header: "Employee", cell: ({ row }) => <span className="text-sm font-medium">{getEmployeeName(row.original.employeeId)}</span> },
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm">{row.original.name}</span> },
    { accessorKey: "type", header: "Type", cell: ({ row }) => <span className="text-sm capitalize">{row.original.type}</span> },
    { accessorKey: "amount", header: "Amount", cell: ({ row }) => <span className="text-sm font-mono">{row.original.type === "percentage" ? `${row.original.amount}%` : `PGK ${parseFloat(row.original.amount).toFixed(2)}`}</span> },
    { accessorKey: "frequency", header: "Frequency", cell: ({ row }) => <span className="text-sm capitalize">{row.original.frequency}</span> },
    { accessorKey: "isTaxable", header: "Taxable", cell: ({ row }) => <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${row.original.isTaxable ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{row.original.isTaxable ? "Yes" : "No"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Allowances" subtitle="Manage employee allowances and rates."
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Allowance</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="allowances"
        title="All allowances"
        subtitle="Search, sort, and export allowances"
        columns={columns} data={allowances} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No allowances" emptyDescription="Set up allowances for employees."
        emptyAction={<button className="btn-primary" onClick={() => setShowForm(true)}>Create Allowance</button>}
      />
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title="Create Allowance"
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={!form.employeeId || !form.name || createMutation.isPending}>Create</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="label">Employee</label>
            <select value={form.employeeId} onChange={(e) => setForm((p) => ({ ...p, employeeId: e.target.value }))} className="select">
              <option value="">Select employee</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{e.employeeNumber} - {e.firstName} {e.lastName}</option>)}
            </select>
          </div>
          <div><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" placeholder="Housing Allowance" /></div>
          <div>
            <label className="label">Type</label>
            <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="select">
              <option value="fixed">Fixed</option>
              <option value="percentage">Percentage</option>
            </select>
          </div>
          <div><label className="label">{form.type === "percentage" ? "Percentage" : "Amount (PGK)"}</label><input type="number" step="0.01" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))} className="input" /></div>
          <div>
            <label className="label">Frequency</label>
            <select value={form.frequency} onChange={(e) => setForm((p) => ({ ...p, frequency: e.target.value }))} className="select">
              <option value="once">Once</option><option value="weekly">Weekly</option><option value="fortnightly">Fortnightly</option><option value="monthly">Monthly</option><option value="annually">Annually</option>
            </select>
          </div>
          <div><label className="label">Taxable</label><select value={form.isTaxable ? "true" : "false"} onChange={(e) => setForm((p) => ({ ...p, isTaxable: e.target.value === "true" }))} className="select"><option value="true">Yes</option><option value="false">No</option></select></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
