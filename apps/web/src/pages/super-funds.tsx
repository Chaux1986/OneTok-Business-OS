import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, ConfirmDialog } from "../components/index.js";

interface SuperFund { id: string; name: string; fundNumber: string; employerNumber: string; contactEmail: string; isActive: boolean; }

export function SuperFundsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<SuperFund>>({ name: "", fundNumber: "", employerNumber: "", contactEmail: "", isActive: true });

  const { data: funds = [], isLoading } = useQuery({
    queryKey: ["super-funds"],
    queryFn: async () => { const { data } = await api.get("/super-funds"); return data.data as SuperFund[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: Partial<SuperFund>) => api.post("/super-funds", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["super-funds"] }); setShowForm(false); toast.success("Super fund created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...d }: Partial<SuperFund> & { id: string }) => api.put(`/super-funds/${id}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["super-funds"] }); setShowForm(false); toast.success("Super fund updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/super-funds/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["super-funds"] }); setDeletingId(null); toast.success("Super fund deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<SuperFund>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "fundNumber", header: "Fund Number", cell: ({ row }) => <span className="text-sm font-mono">{row.original.fundNumber}</span> },
    { accessorKey: "employerNumber", header: "Employer Number", cell: ({ row }) => <span className="text-sm font-mono">{row.original.employerNumber}</span> },
    { accessorKey: "contactEmail", header: "Email", cell: ({ row }) => <span className="text-sm">{row.original.contactEmail || "—"}</span> },
    { accessorKey: "isActive", header: "Active", cell: ({ row }) => <span className={`text-sm ${row.original.isActive ? "text-green-600" : "text-gray-400"}`}>{row.original.isActive ? "Yes" : "No"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); setForm(row.original); setShowForm(true); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Super Funds" subtitle="Manage superannuation funds and contributions."
        actions={<button className="btn-primary" onClick={() => { setForm({ name: "", fundNumber: "", employerNumber: "", contactEmail: "", isActive: true }); setShowForm(true); }}>New Super Fund</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="super-funds"
        title="All funds"
        subtitle="Search, sort, and export funds"
        columns={columns} data={funds} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No super funds" emptyDescription="Add superannuation fund providers."
        emptyAction={<button className="btn-primary" onClick={() => { setForm({ name: "", fundNumber: "", employerNumber: "", contactEmail: "", isActive: true }); setShowForm(true); }}>Create Fund</button>}
      />
      <ModalV2 open={showForm} onClose={() => setShowForm(false)} title={form.id ? "Edit Super Fund" : "Create Super Fund"}
        footer={<><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="btn-primary" onClick={() => form.id ? updateMutation.mutate(form as any) : createMutation.mutate(form)} disabled={createMutation.isPending}>{form.id ? "Update" : "Create"}</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Fund Name</label><input value={form.name || ""} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div><label className="label">Fund Number</label><input value={form.fundNumber || ""} onChange={(e) => setForm((p) => ({ ...p, fundNumber: e.target.value }))} className="input" /></div>
          <div><label className="label">Employer Number</label><input value={form.employerNumber || ""} onChange={(e) => setForm((p) => ({ ...p, employerNumber: e.target.value }))} className="input" /></div>
          <div><label className="label">Contact Email</label><input type="email" value={form.contactEmail || ""} onChange={(e) => setForm((p) => ({ ...p, contactEmail: e.target.value }))} className="input" /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
