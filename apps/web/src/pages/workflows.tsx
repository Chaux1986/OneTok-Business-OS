import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Workflow { id: string; name: string; description: string | null; entityType: string | null; triggerEvent: string | null; isActive: boolean; }

const emptyForm = { name: "", description: "", entityType: "", triggerEvent: "", isActive: true };

export function WorkflowsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: workflows = [], isLoading } = useQuery({
    queryKey: ["workflows"],
    queryFn: async () => { const { data } = await api.get("/workflows"); return data.data as Workflow[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/workflows", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["workflows"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Workflow created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/workflows/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["workflows"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Workflow updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/workflows/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["workflows"] }); setDeletingId(null); toast.success("Workflow deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: Workflow) {
    setForm({ name: row.name, description: row.description ?? "", entityType: row.entityType ?? "", triggerEvent: row.triggerEvent ?? "", isActive: row.isActive });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<Workflow>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "entityType", header: "Entity Type", cell: ({ row }) => <span className="text-sm">{row.original.entityType || "—"}</span> },
    { accessorKey: "triggerEvent", header: "Trigger Event", cell: ({ row }) => <span className="text-sm">{row.original.triggerEvent || "—"}</span> },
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
      <PageHeaderV2 title="Workflows" subtitle="Design and manage automation workflows."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Workflow</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="workflows"
        title="All workflows"
        subtitle="Search, sort, and export workflows"
        columns={columns} data={workflows} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No workflows" emptyDescription="Automate your business processes."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Workflow</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Workflow" : "Create Workflow"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.name}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} /></div>
          <div><label className="label">Entity Type</label><input value={form.entityType} onChange={(e) => setForm((p) => ({ ...p, entityType: e.target.value }))} className="input" /></div>
          <div><label className="label">Trigger Event</label><input value={form.triggerEvent} onChange={(e) => setForm((p) => ({ ...p, triggerEvent: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Active</label>
            <label className="flex items-center gap-2 mt-2"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))} className="h-4 w-4" /><span className="text-sm">{form.isActive ? "Active" : "Inactive"}</span></label>
          </div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
