import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface BiDashboard { id: string; name: string; description: string | null; layout: string | null; isActive: boolean; }

const emptyForm = { name: "", description: "", layout: "", isActive: true };

export function BiDashboardsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: dashboards = [], isLoading } = useQuery({
    queryKey: ["bi-dashboards"],
    queryFn: async () => { const { data } = await api.get("/bi-dashboards"); return data.data as BiDashboard[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/bi-dashboards", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["bi-dashboards"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Dashboard created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/bi-dashboards/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["bi-dashboards"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Dashboard updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/bi-dashboards/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["bi-dashboards"] }); setDeletingId(null); toast.success("Dashboard deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: BiDashboard) {
    setForm({ name: row.name, description: row.description ?? "", layout: row.layout ?? "", isActive: row.isActive });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<BiDashboard>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "description", header: "Description", cell: ({ row }) => <span className="text-sm">{row.original.description || "—"}</span> },
    { accessorKey: "layout", header: "Layout", cell: ({ row }) => <span className="text-sm">{row.original.layout || "—"}</span> },
    { accessorKey: "isActive", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.isActive ? "active" : "inactive"} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="BI Dashboards" subtitle="Manage business intelligence dashboards."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Dashboard</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="bi-dashboards"
        title="All dashboards"
        subtitle="Search, sort, and export dashboards"
        columns={columns} data={dashboards} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No dashboards" emptyDescription="Create interactive business intelligence dashboards."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Dashboard</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Dashboard" : "Create Dashboard"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.name}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div><label className="label">Active</label>
            <label className="flex items-center gap-2 mt-2"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))} className="h-4 w-4" /><span className="text-sm">{form.isActive ? "Active" : "Inactive"}</span></label>
          </div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} /></div>
          <div className="col-span-2"><label className="label">Layout</label><textarea value={form.layout} onChange={(e) => setForm((p) => ({ ...p, layout: e.target.value }))} className="input" rows={4} /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
