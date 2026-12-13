import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface Integration { id: string; name: string; providerId: string; status: string; lastSyncedAt: string; }

const emptyForm = { name: "", providerId: "", status: "connected", lastSyncedAt: "" };

export function IntegrationsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: integrations = [], isLoading } = useQuery({
    queryKey: ["integrations"],
    queryFn: async () => { const { data } = await api.get("/integrations"); return data.data as Integration[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/integrations", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["integrations"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Integration created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/integrations/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["integrations"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Integration updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/integrations/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["integrations"] }); setDeletingId(null); toast.success("Integration deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: Integration) {
    setForm({ name: row.name, providerId: row.providerId ?? "", status: row.status, lastSyncedAt: row.lastSyncedAt ?? "" });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<Integration>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "providerId", header: "Provider", cell: ({ row }) => <span className="text-sm">{row.original.providerId || "—"}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status.replace("_", " ")} /> },
    { accessorKey: "lastSyncedAt", header: "Last Synced", cell: ({ row }) => <span className="text-sm">{row.original.lastSyncedAt ? new Date(row.original.lastSyncedAt).toLocaleString() : "—"}</span> },
    { id: "actions", header: "", cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
        <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
      </div>
    )},
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Integrations" subtitle="Connect and manage business integrations."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Integration</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="integrations"
        title="All integrations"
        subtitle="Search, sort, and export integrations"
        columns={columns} data={integrations} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No integrations" emptyDescription="Connect external systems to your business."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Integration</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Integration" : "Create Integration"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.name}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Provider ID</label><input value={form.providerId} onChange={(e) => setForm((p) => ({ ...p, providerId: e.target.value }))} className="input" /></div>
          <div><label className="label">Status</label><select value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))} className="select"><option value="connected">Connected</option><option value="disconnected">Disconnected</option><option value="error">Error</option></select></div>
          <div><label className="label">Last Synced At</label><input type="datetime-local" value={form.lastSyncedAt} onChange={(e) => setForm((p) => ({ ...p, lastSyncedAt: e.target.value }))} className="input" /></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure you want to delete this integration?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
