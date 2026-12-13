import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface IntegrationProvider { id: string; name: string; type: string; description: string | null; isActive: boolean; }

const emptyForm = { name: "", type: "", description: "", isActive: true };

export function IntegrationProvidersPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: providers = [], isLoading } = useQuery({
    queryKey: ["integration-providers"],
    queryFn: async () => { const { data } = await api.get("/integration-providers"); return data.data as IntegrationProvider[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/integration-providers", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["integration-providers"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Provider created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/integration-providers/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["integration-providers"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Provider updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/integration-providers/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["integration-providers"] }); setDeletingId(null); toast.success("Provider deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: IntegrationProvider) {
    setForm({ name: row.name, type: row.type ?? "", description: row.description ?? "", isActive: row.isActive });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<IntegrationProvider>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "type", header: "Type", cell: ({ row }) => <span className="text-sm capitalize">{row.original.type || "—"}</span> },
    { accessorKey: "description", header: "Description", cell: ({ row }) => <span className="text-sm">{row.original.description || "—"}</span> },
    { accessorKey: "isActive", header: "Active", cell: ({ row }) => <StatusBadge status={row.original.isActive ? "active" : "inactive"} /> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Integration Providers" subtitle="Manage available integration providers."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Provider</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="integration-providers"
        title="All providers"
        subtitle="Search, sort, and export providers"
        columns={columns} data={providers} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No providers" emptyDescription="Add external systems your business integrates with."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Provider</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Provider" : "Create Provider"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.name}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Type</label><input value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="input" placeholder="crm, accounting, hr, ecommerce..." /></div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} /></div>
          <div className="flex items-center gap-2 mt-2"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))} className="checkbox" id="isActive" /><label htmlFor="isActive" className="text-sm">Active</label></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure you want to delete this integration provider?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
