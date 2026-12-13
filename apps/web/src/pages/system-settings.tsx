import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface SystemSetting { id: string; key: string; value: string; description: string | null; isActive: boolean; }

const emptyForm = { key: "", value: "", description: "", isActive: true };

export function SystemSettingsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: settings = [], isLoading } = useQuery({
    queryKey: ["system-settings"],
    queryFn: async () => { const { data } = await api.get("/system-settings"); return data.data as SystemSetting[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/system-settings", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["system-settings"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Setting created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/system-settings/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["system-settings"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Setting updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/system-settings/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["system-settings"] }); setDeletingId(null); toast.success("Setting deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: SystemSetting) {
    setForm({ key: row.key, value: row.value, description: row.description ?? "", isActive: row.isActive });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<SystemSetting>[] = [
    { accessorKey: "key", header: "Key", cell: ({ row }) => <span className="text-sm font-mono font-medium">{row.original.key}</span> },
    { accessorKey: "value", header: "Value", cell: ({ row }) => <span className="text-sm">{row.original.value}</span> },
    { accessorKey: "description", header: "Description", cell: ({ row }) => <span className="text-sm">{row.original.description || "—"}</span> },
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
      <PageHeaderV2 title="System Settings" subtitle="Configure system-wide settings for the workspace."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Setting</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="system-settings"
        title="All settings"
        subtitle="Search, sort, and export settings"
        columns={columns} data={settings} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No settings" emptyDescription="Configure system-wide preferences and constants."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Setting</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Setting" : "Create Setting"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.key || !form.value}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Key</label><input value={form.key} onChange={(e) => setForm((p) => ({ ...p, key: e.target.value }))} className="input" /></div>
          <div><label className="label">Value</label><input value={form.value} onChange={(e) => setForm((p) => ({ ...p, value: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Description</label><textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" rows={2} /></div>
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
