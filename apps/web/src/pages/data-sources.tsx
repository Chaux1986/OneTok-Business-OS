import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface DataSource { id: string; name: string; type: string; connectionConfig: string | null; isActive: boolean; }

const emptyForm = { name: "", type: "", connectionConfig: "", isActive: true };

export function DataSourcesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: sources = [], isLoading } = useQuery({
    queryKey: ["data-sources"],
    queryFn: async () => { const { data } = await api.get("/data-sources"); return data.data as DataSource[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/data-sources", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["data-sources"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Source created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/data-sources/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["data-sources"] }); setShowForm(false); setEditingId(null); setForm(emptyForm); toast.success("Source updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/data-sources/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["data-sources"] }); setDeletingId(null); toast.success("Source deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleEdit(row: DataSource) {
    setForm({ name: row.name, type: row.type, connectionConfig: row.connectionConfig ?? "", isActive: row.isActive });
    setEditingId(row.id);
    setShowForm(true);
  }

  const columns: ColumnDef<DataSource>[] = [
    { accessorKey: "name", header: "Name", cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
    { accessorKey: "type", header: "Type", cell: ({ row }) => <span className="text-sm capitalize">{row.original.type}</span> },
    { accessorKey: "connectionConfig", header: "Connection", cell: ({ row }) => <span className="text-sm">{row.original.connectionConfig || "—"}</span> },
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
      <PageHeaderV2 title="Data Sources" subtitle="Connect and manage data sources for reporting."
        actions={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>New Source</button>}
      />
      <AdvancedDataTable
        exportable={true}
        exportFilename="data-sources"
        title="All sources"
        subtitle="Search, sort, and export sources"
        columns={columns} data={sources} isLoading={isLoading} searchable={true} pageSize={10}
        emptyTitle="No sources" emptyDescription="Connect databases and external services for analytics."
        emptyAction={<button className="btn-primary" onClick={() => { setForm(emptyForm); setEditingId(null); setShowForm(true); }}>Create Source</button>}
      />
      <ModalV2 open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }} title={editingId ? "Edit Source" : "Create Source"}
        footer={<><button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button><button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.name || !form.type}>Save</button></>}
      >
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label">Name</label><input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="input" /></div>
          <div><label className="label">Type</label><input value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="input" /></div>
          <div className="col-span-2"><label className="label">Connection Config</label><textarea value={form.connectionConfig} onChange={(e) => setForm((p) => ({ ...p, connectionConfig: e.target.value }))} className="input" rows={4} /></div>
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
