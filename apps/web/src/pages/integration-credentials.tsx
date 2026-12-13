import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface IntegrationCredential { id: string; integrationId: string; name: string; credentialValue: string | null; isActive: boolean; }

const emptyForm = { integrationId: "", name: "", credentialValue: "", isActive: true };

export function IntegrationCredentialsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: credentials = [], isLoading } = useQuery({
    queryKey: ["integration-credentials"],
    queryFn: async () => { const { data } = await api.get("/integration-credentials"); return data.data as IntegrationCredential[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/integration-credentials", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["integration-credentials"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Credential created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/integration-credentials/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["integration-credentials"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Credential updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/integration-credentials/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["integration-credentials"] }); setDeletingId(null); toast.success("Credential deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: IntegrationCredential) {
    setForm({ integrationId: row.integrationId ?? "", name: row.name, credentialValue: row.credentialValue ?? "", isActive: row.isActive });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<IntegrationCredential>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "integrationId", header: "Integration", cell: ({ row }) => <span className="text-sm">{row.original.integrationId || "—"}</span> },
    { accessorKey: "credentialValue", header: "Value", cell: ({ row }) => <span className="text-sm font-mono">{row.original.credentialValue ? "••••••••" : "—"}</span> },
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
      <PageHeaderV2 title="Integration Credentials" subtitle="Manage credentials for connected integrations."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Credential</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="integration-credentials"
        title="All credentials"
        subtitle="Search, sort, and export credentials"
        columns={columns} data={credentials} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No credentials" emptyDescription="Store secrets used by your integrations."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Credential</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Credential" : "Create Credential"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.name || !form.integrationId}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Integration ID</label><input value={form.integrationId} onChange={(e) => setForm((p) => ({ ...p, integrationId: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Credential Value</label><input type="password" value={form.credentialValue} onChange={(e) => setForm((p) => ({ ...p, credentialValue: e.target.value }))} className="input" /></div>
          <div className="flex items-center gap-2 mt-2"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))} className="checkbox" id="isActive" /><label htmlFor="isActive" className="text-sm">Active</label></div>
        </div>
      </ModalV2>
      <ConfirmDialog open={!!deletingId} title="Delete" message="Are you sure you want to delete this credential?" confirmLabel="Delete" variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)} onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
